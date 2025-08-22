# AI QR Code Generator

Command-line tool to generate customizable QR codes, optionally embedding a logo image.

## Installation

```bash
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

## Usage

```bash
python main.py "https://example.com" --output example.png --fill-color "#1a73e8" --back-color "white" --logo logo.png --logo-size 120 120
```

Arguments:

* `DATA` – text or URL to encode.
* `--output` – output PNG file path (default `qr.png`).
* `--box-size` – box size in pixels (default 10).
* `--border` – border size in boxes (default 4).
* `--fill-color` – QR code color.
* `--back-color` – background color.
* `--logo` – optional logo path to embed at center.
* `--logo-size` – two integers (width height) defining logo thumbnail size.

## Example

![Sample](sample_qr.png)