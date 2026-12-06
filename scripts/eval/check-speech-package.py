import argparse
import csv
import hashlib
import json
from pathlib import Path
import wave


def validate_package(root):
    root = Path(root).resolve()
    with (root / 'manifest.csv').open(encoding='utf-8-sig', newline='') as handle:
        rows = list(csv.DictReader(handle))
    if not rows or len({row['id'] for row in rows}) != len(rows):
        raise ValueError('Manifest must contain unique, nonempty records')
    for row in rows:
        path = (root / row['audio']).resolve()
        if not path.is_relative_to(root / 'audio'):
            raise ValueError('Audio outside package')
        if hashlib.sha256(path.read_bytes()).hexdigest() != row['sha256']:
            raise ValueError('WAV hash mismatch')
        with wave.open(str(path), 'rb') as audio:
            if (audio.getnchannels(), audio.getsampwidth(), audio.getframerate()) != (1, 2, 16000):
                raise ValueError('Expected mono PCM16 at 16000 Hz')
            seconds = audio.getnframes() / 16000
            if seconds > 29 or abs(seconds - float(row['seconds'])) > 0.0005:
                raise ValueError('WAV duration mismatch or limit exceeded')
    return {'files': len(rows), 'controls': sum(not row['reference'] for row in rows)}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Validate a local synthetic speech package without model or network access.')
    parser.add_argument('root', type=Path)
    print(json.dumps(validate_package(parser.parse_args().root)))
