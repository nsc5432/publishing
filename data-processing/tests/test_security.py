import importlib
import os
import secrets
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, call, patch


ROOT = Path(__file__).resolve().parents[1]
MODULES = ("data-processing", "bdpsg-cnt-recommendation")


def load_common(module):
    module_names = ("common", "pipeline_config")
    previous = {name: sys.modules.pop(name) for name in module_names if name in sys.modules}
    try:
        with patch.object(sys, "path", [str(ROOT / module), *sys.path]):
            return importlib.import_module("common")
    finally:
        for name in module_names:
            sys.modules.pop(name, None)
        sys.modules.update(previous)


class SecurityTests(unittest.TestCase):
    def setUp(self):
        self.password = f" {secrets.token_urlsafe(16)} "
        self.settings = {
            "DB_HOST": "db.example.invalid",
            "DB_PORT": 8629,
            "DB_NAME": "test_db",
            "DB_USER": "test_user",
            "DB_PASSWORD": self.password,
        }

    def test_db_settings_are_required_and_passed_as_separate_arguments(self):
        for module in MODULES:
            with self.subTest(module=module):
                common = load_common(module)
                with tempfile.TemporaryDirectory() as folder:
                    config_path = Path(folder) / "config.py"
                    jar_path = Path(folder) / "tibero-jdbc-18.jar"
                    jar_path.touch()
                    with (
                        patch.dict(sys.modules),
                        patch.object(sys, "path", [folder, *sys.path]),
                        patch.object(common, "MODULE_DIR", folder),
                        patch.object(common, "JDBC_JAR", str(jar_path)),
                        patch.object(common.jaydebeapi, "connect") as connect,
                    ):
                        sys.modules.pop("config", None)
                        with self.assertRaisesRegex(RuntimeError, r"config\.py"):
                            common.get_connection()
                        connect.assert_not_called()

                        config_path.write_text(
                            "\n".join(f"{name} = {value!r}" for name, value in self.settings.items()),
                            encoding="utf-8",
                        )
                        self.assertIs(common.get_connection(), connect.return_value)
                        _, url, credentials, _ = connect.call_args.args
                        self.assertEqual(url, "jdbc:tibero:thin:@db.example.invalid:8629:test_db")
                        self.assertEqual(credentials, [self.settings["DB_USER"], self.password])

    def test_driver_failures_hide_sensitive_details_and_roll_back_writes(self):
        for module in MODULES:
            with self.subTest(module=module):
                common = load_common(module)
                driver_error = common.jaydebeapi.DatabaseError(self.password)
                with (
                    patch.dict(sys.modules, {"config": SimpleNamespace(**self.settings)}),
                    patch.object(common.os.path, "isfile", return_value=True),
                    patch.object(common.jaydebeapi, "connect", side_effect=driver_error),
                ):
                    with self.assertRaises(RuntimeError) as connect_failure:
                        common.get_connection()
                    self.assertNotIn(self.password, str(connect_failure.exception))
                    self.assertTrue(connect_failure.exception.__suppress_context__)

                conn = Mock()
                with patch.object(common, "get_connection", return_value=conn):
                    with self.assertRaises(RuntimeError) as work_failure:
                        with common.database_connection(write=True):
                            raise driver_error
                self.assertNotIn(self.password, str(work_failure.exception))
                self.assertTrue(work_failure.exception.__suppress_context__)
                self.assertEqual(conn.mock_calls, [call.jconn.setAutoCommit(False), call.rollback(), call.close()])

    def test_only_documented_date_and_prior_paths_are_accepted(self):
        data = load_common("data-processing")
        recommendation = load_common("bdpsg-cnt-recommendation")
        with self.assertRaises(ValueError):
            data.get_period_dir("20260230", "20260301")
        with self.assertRaises(ValueError):
            recommendation.get_data_dir("20260301/other")
        with self.assertRaises(ValueError):
            data.get_prior_path("../other", "prior.csv")
        self.assertEqual(data.get_period_dir("20260228", "20260301"), os.path.join("data", "260228-260301"))
        expected = ROOT / "data-processing" / "data" / "init-data" / "step4-bg-rate.csv"
        with patch.object(data, "BASE_DIR", str(expected.parents[1])):
            self.assertEqual(data.get_prior_path("init-data", expected.name), expected.resolve())

    def test_log_dir_must_be_an_existing_directory(self):
        for module in MODULES:
            with self.subTest(module=module):
                common = load_common(module)
                parser = common.argparse.ArgumentParser()
                common.add_log_dir_arg(parser)
                with tempfile.TemporaryDirectory() as folder:
                    args = parser.parse_args(["--log-dir", folder])
                    self.assertEqual(args.log_dir, os.path.realpath(folder))
                    with patch.object(parser, "exit", side_effect=SystemExit), patch("sys.stderr"):
                        with self.assertRaises(SystemExit):
                            parser.parse_args(["--log-dir", os.path.join(folder, "missing")])


if __name__ == "__main__":
    unittest.main()
