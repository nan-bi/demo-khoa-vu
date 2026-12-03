import csv
import hashlib
import importlib.util
from pathlib import Path
import tempfile
import unittest
import wave

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('stress', ROOT/'scripts/eval/evaluate-speech-stress.py')
stress = importlib.util.module_from_spec(spec)
spec.loader.exec_module(stress)
package_spec = importlib.util.spec_from_file_location('speech_package', ROOT/'scripts/eval/check-speech-package.py')
package = importlib.util.module_from_spec(package_spec)
package_spec.loader.exec_module(package)


class StressTests(unittest.TestCase):
    def test_edits_and_unicode(self):
        self.assertEqual(stress.distance(['a', 'b'], ['a', 'c', 'd']), 2)
        self.assertEqual(stress.metrics('Vú trái!', 'vú trái')['word_edits'], 0)
        self.assertEqual(stress.metrics('không thấy khối', 'thấy khối')['word_edits'], 1)

    def test_aliases_and_word_boundaries(self):
        self.assertEqual(stress.metrics('', 'Vú trái 2 cm', 'vú trái|hai xen ti mét~2 cm')['missing_anchors'], '')
        self.assertEqual(stress.metrics('', 'mười hai', 'hai mươi')['missing_anchors'], 'hai mươi')

    def test_empty_summary(self):
        result = stress.summary([])
        self.assertIsNone(result['wer'])
        self.assertEqual(result['rtf'], 0)
        self.assertEqual(stress.percentile([1, 2, 3], .5), 2)

    def test_committed_manifest_metadata(self):
        root = ROOT / 'speech-test-data'
        with (root/'manifest.csv').open(encoding='utf-8-sig', newline='') as f:
            rows = list(csv.DictReader(f))
        self.assertEqual(len(rows), 486)
        self.assertEqual(len({r['id'] for r in rows}), 486)
        self.assertEqual(sum(not r['reference'] for r in rows), 6)
        for row in rows:
            self.assertTrue((root / row['audio']).resolve().is_relative_to(root / 'audio'))
            self.assertRegex(row['sha256'], r'^[0-9a-f]{64}$')

    def make_package(self, root):
        (root / 'audio').mkdir()
        rows = []
        for name, reference in [('spoken', 'Synthetic speech fixture'), ('control', '')]:
            path = root / 'audio' / f'{name}.wav'
            with wave.open(str(path), 'wb') as audio:
                audio.setnchannels(1)
                audio.setsampwidth(2)
                audio.setframerate(16000)
                audio.writeframes(b'\0\0' * 160)
            rows.append({'id': name, 'audio': f'audio/{name}.wav', 'reference': reference,
                         'sha256': hashlib.sha256(path.read_bytes()).hexdigest(), 'seconds': '0.01'})
        self.write_manifest(root, rows)
        return rows

    def write_manifest(self, root, rows):
        with (root / 'manifest.csv').open('w', encoding='utf-8-sig', newline='') as handle:
            writer = csv.DictWriter(handle, fieldnames=list(rows[0]))
            writer.writeheader()
            writer.writerows(rows)

    def test_manifest_audio_integrity(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            self.make_package(root)
            self.assertEqual(package.validate_package(root), {'files': 2, 'controls': 1})

    def test_missing_and_corrupted_audio_are_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            rows = self.make_package(root)
            path = root / rows[0]['audio']
            original = path.read_bytes()
            path.unlink()
            with self.assertRaises(FileNotFoundError):
                package.validate_package(root)
            path.write_bytes(original + b'changed')
            with self.assertRaisesRegex(ValueError, 'hash mismatch'):
                package.validate_package(root)

    def test_audio_path_escape_and_duplicate_ids_are_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            rows = self.make_package(root)
            rows[0]['audio'] = '../outside.wav'
            self.write_manifest(root, rows)
            with self.assertRaisesRegex(ValueError, 'outside package'):
                package.validate_package(root)
            rows[0]['audio'] = 'audio/spoken.wav'
            rows[1]['id'] = rows[0]['id']
            self.write_manifest(root, rows)
            with self.assertRaisesRegex(ValueError, 'unique'):
                package.validate_package(root)

    def test_invalid_audio_format_and_duration_are_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            rows = self.make_package(root)
            rows[0]['seconds'] = '2.0'
            self.write_manifest(root, rows)
            with self.assertRaisesRegex(ValueError, 'duration'):
                package.validate_package(root)
            path = root / rows[0]['audio']
            with wave.open(str(path), 'wb') as audio:
                audio.setnchannels(2)
                audio.setsampwidth(2)
                audio.setframerate(16000)
                audio.writeframes(b'\0\0\0\0' * 160)
            rows[0]['sha256'] = hashlib.sha256(path.read_bytes()).hexdigest()
            self.write_manifest(root, rows)
            with self.assertRaisesRegex(ValueError, 'mono PCM16'):
                package.validate_package(root)


if __name__ == '__main__':
    unittest.main()
