use std::fs::{self, File};
use std::io::{self, Write};
use std::path::{Path, PathBuf};

use serde::Serialize;

const DATA_FILE: &str = "astrolabe.json";
const TEMP_FILE: &str = "astrolabe.json.tmp";
const KEPT_BACKUPS: usize = 14;
const BACKUP_KINDS: [&str; 4] = ["jour", "import", "restauration", "maj"];

#[derive(Debug, PartialEq, Serialize)]
#[serde(tag = "status", rename_all = "camelCase")]
pub enum Loaded {
    Empty,
    Ready {
        text: String,
    },
    /// The data file is unreadable (moved to `set_aside`) or gone while backups remain.
    #[serde(rename_all = "camelCase")]
    Damaged {
        set_aside: Option<String>,
    },
}

pub struct Store {
    dir: PathBuf,
}

impl Store {
    pub fn new(dir: PathBuf) -> Self {
        Self { dir }
    }

    pub fn dir(&self) -> &Path {
        &self.dir
    }

    /// `stamp` is the local time, `AAAA-MM-JJTHHMMSS`.
    pub fn load(&self, stamp: &str) -> io::Result<Loaded> {
        check_stamp(stamp)?;
        fs::create_dir_all(self.backup_dir())?;
        let bytes = match fs::read(self.data_file()) {
            Ok(bytes) => bytes,
            Err(e) if e.kind() == io::ErrorKind::NotFound => {
                return Ok(if self.backups()?.is_empty() {
                    Loaded::Empty
                } else {
                    Loaded::Damaged { set_aside: None }
                });
            }
            Err(e) => return Err(e),
        };
        match String::from_utf8(bytes) {
            Ok(text) if is_data(&text) => Ok(Loaded::Ready { text }),
            _ => Ok(Loaded::Damaged {
                set_aside: Some(self.set_aside(stamp)?),
            }),
        }
    }

    pub fn save(&self, text: &str, stamp: &str) -> io::Result<()> {
        check_stamp(stamp)?;
        check_data(text)?;
        let day = &stamp[..10];
        if !self
            .backups()?
            .iter()
            .any(|name| name.starts_with(day) && name.ends_with("-jour.json"))
        {
            self.backup("jour", stamp)?;
        }
        write_safely(
            &self.dir.join(TEMP_FILE),
            &self.data_file(),
            text.as_bytes(),
        )
    }

    /// Swaps all the data at once, after a backup of the current data.
    pub fn replace(&self, text: &str, kind: &str, stamp: &str) -> io::Result<()> {
        check_data(text)?;
        self.backup(kind, stamp)?;
        write_safely(
            &self.dir.join(TEMP_FILE),
            &self.data_file(),
            text.as_bytes(),
        )
    }

    pub fn backup(&self, kind: &str, stamp: &str) -> io::Result<()> {
        check_stamp(stamp)?;
        if !BACKUP_KINDS.contains(&kind) {
            return Err(invalid("Type de sauvegarde inconnu."));
        }
        let text = match fs::read_to_string(self.data_file()) {
            Ok(text) if is_data(&text) => text,
            Ok(_) => return Err(invalid("Le fichier de données est illisible.")),
            Err(e) if e.kind() == io::ErrorKind::NotFound => return Ok(()),
            Err(e) => return Err(e),
        };
        let target = self.backup_dir().join(format!("{stamp}-{kind}.json"));
        write_safely(&self.dir.join("sauvegarde.tmp"), &target, text.as_bytes())?;
        for old in self.backups()?.iter().skip(KEPT_BACKUPS) {
            fs::remove_file(self.backup_dir().join(old))?;
        }
        Ok(())
    }

    /// Newest first.
    pub fn backups(&self) -> io::Result<Vec<String>> {
        let mut names = Vec::new();
        for entry in fs::read_dir(self.backup_dir())? {
            if let Ok(name) = entry?.file_name().into_string() {
                if is_backup_name(&name) {
                    names.push(name);
                }
            }
        }
        names.sort_unstable_by(|a, b| b.cmp(a));
        Ok(names)
    }

    pub fn read_backup(&self, name: &str) -> io::Result<String> {
        if !is_backup_name(name) {
            return Err(invalid("Nom de sauvegarde incorrect."));
        }
        let text = fs::read_to_string(self.backup_dir().join(name))?;
        check_data(&text)?;
        Ok(text)
    }

    pub fn export(&self, target: &Path) -> io::Result<()> {
        let text = fs::read_to_string(self.data_file())?;
        check_data(&text)?;
        let mut temp = target.as_os_str().to_owned();
        temp.push(".tmp");
        write_safely(Path::new(&temp), target, text.as_bytes())
    }

    fn set_aside(&self, stamp: &str) -> io::Result<String> {
        let name = format!("illisible-{stamp}.json");
        fs::rename(self.data_file(), self.dir.join(&name))?;
        Ok(name)
    }

    fn data_file(&self) -> PathBuf {
        self.dir.join(DATA_FILE)
    }

    fn backup_dir(&self) -> PathBuf {
        self.dir.join("sauvegardes")
    }
}

fn write_safely(temp: &Path, target: &Path, bytes: &[u8]) -> io::Result<()> {
    let mut file = File::create(temp)?;
    file.write_all(bytes)?;
    file.sync_all()?;
    drop(file);
    fs::rename(temp, target)
}

fn is_data(text: &str) -> bool {
    serde_json::from_str::<serde_json::Value>(text).is_ok_and(|v| v["schemaVersion"].is_u64())
}

fn check_data(text: &str) -> io::Result<()> {
    if is_data(text) {
        Ok(())
    } else {
        Err(invalid("Ce fichier ne contient pas de données Astrolabe."))
    }
}

fn check_stamp(stamp: &str) -> io::Result<()> {
    if is_stamp(stamp) {
        Ok(())
    } else {
        Err(invalid("Date incorrecte."))
    }
}

fn is_stamp(stamp: &str) -> bool {
    stamp.len() == 17
        && stamp.bytes().enumerate().all(|(i, b)| match i {
            4 | 7 => b == b'-',
            10 => b == b'T',
            _ => b.is_ascii_digit(),
        })
}

fn is_backup_name(name: &str) -> bool {
    name.split_at_checked(17).is_some_and(|(stamp, rest)| {
        is_stamp(stamp)
            && rest
                .strip_prefix('-')
                .and_then(|r| r.strip_suffix(".json"))
                .is_some_and(|kind| BACKUP_KINDS.contains(&kind))
    })
}

fn invalid(message: &str) -> io::Error {
    io::Error::new(io::ErrorKind::InvalidData, message)
}

#[cfg(test)]
mod tests {
    use super::*;

    const A: &str = r#"{"schemaVersion":1,"nom":"Zoé"}"#;
    const B: &str = r#"{"schemaVersion":1,"nom":"Léa"}"#;

    fn store() -> (tempfile::TempDir, Store) {
        let dir = tempfile::tempdir().unwrap();
        let store = Store::new(dir.path().join("données"));
        store.load("2026-01-01T000000").unwrap();
        (dir, store)
    }

    fn ready(text: &str) -> Loaded {
        Loaded::Ready { text: text.into() }
    }

    #[test]
    fn first_launch_then_save_and_reload() {
        let (_dir, s) = store();
        assert_eq!(s.load("2026-12-31T235959").unwrap(), Loaded::Empty);
        s.save(A, "2026-12-31T235959").unwrap();
        assert_eq!(s.load("2027-01-01T000000").unwrap(), ready(A));
    }

    #[test]
    fn one_backup_a_day_with_the_previous_state() {
        let (_dir, s) = store();
        s.save(A, "2026-12-30T100000").unwrap();
        s.save(B, "2026-12-31T100000").unwrap();
        s.save(A, "2026-12-31T110000").unwrap();
        assert_eq!(s.backups().unwrap(), ["2026-12-31T100000-jour.json"]);
        assert_eq!(s.read_backup("2026-12-31T100000-jour.json").unwrap(), A);
    }

    #[test]
    fn keeps_the_last_14_backups() {
        let (_dir, s) = store();
        for day in 1..=20 {
            s.save(A, &format!("2027-01-{day:02}T100000")).unwrap();
        }
        let names = s.backups().unwrap();
        assert_eq!(names.len(), 14);
        assert_eq!(names[0], "2027-01-20T100000-jour.json");
        assert_eq!(names[13], "2027-01-07T100000-jour.json");
    }

    #[test]
    fn damaged_file_is_set_aside_untouched() {
        for bad in [
            &b"{\"schemaVersion\":1,"[..],
            b"",
            b"\xff\xfe",
            b"[]",
            b"{}",
        ] {
            let (_dir, s) = store();
            fs::write(s.data_file(), bad).unwrap();
            let name = "illisible-2027-01-02T080000.json";
            assert_eq!(
                s.load("2027-01-02T080000").unwrap(),
                Loaded::Damaged {
                    set_aside: Some(name.into())
                }
            );
            assert_eq!(fs::read(s.dir.join(name)).unwrap(), bad);
            assert!(!s.data_file().exists());
        }
    }

    #[test]
    fn missing_file_with_backups_is_reported() {
        let (_dir, s) = store();
        s.save(A, "2027-01-01T100000").unwrap();
        s.save(B, "2027-01-02T100000").unwrap();
        fs::remove_file(s.data_file()).unwrap();
        assert_eq!(
            s.load("2027-01-03T080000").unwrap(),
            Loaded::Damaged { set_aside: None }
        );
    }

    #[test]
    fn replace_backs_up_what_it_replaces() {
        let (_dir, s) = store();
        s.save(A, "2027-01-01T100000").unwrap();
        s.replace(B, "import", "2027-01-01T110000").unwrap();
        assert_eq!(s.load("2027-01-01T120000").unwrap(), ready(B));
        assert_eq!(s.read_backup("2027-01-01T110000-import.json").unwrap(), A);
    }

    #[test]
    fn refuses_bad_data_and_bad_names_without_touching_the_file() {
        let (_dir, s) = store();
        s.save(A, "2027-01-01T100000").unwrap();
        assert!(s.save("{oups", "2027-01-01T110000").is_err());
        assert!(s.replace("{}", "import", "2027-01-01T110000").is_err());
        assert!(s.save(B, "../../ailleurs").is_err());
        assert!(s.backup("autre", "2027-01-01T110000").is_err());
        assert!(s.read_backup("../astrolabe.json").is_err());
        assert_eq!(s.load("2027-01-01T120000").unwrap(), ready(A));
    }

    #[test]
    fn a_leftover_temp_file_is_harmless() {
        let (_dir, s) = store();
        s.save(A, "2027-01-01T100000").unwrap();
        fs::write(s.dir.join(TEMP_FILE), "{à moitié").unwrap();
        assert_eq!(s.load("2027-01-01T110000").unwrap(), ready(A));
        s.save(B, "2027-01-01T120000").unwrap();
        assert_eq!(s.load("2027-01-01T130000").unwrap(), ready(B));
    }

    #[test]
    fn export_writes_the_same_bytes() {
        let (dir, s) = store();
        s.save(A, "2027-01-01T100000").unwrap();
        let target = dir.path().join("export.json");
        s.export(&target).unwrap();
        assert_eq!(fs::read_to_string(target).unwrap(), A);
    }
}
