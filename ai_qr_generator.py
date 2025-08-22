import io
from typing import Tuple, Optional

import qrcode
from PIL import Image

def generate_qr(
    data: str,
    box_size: int = 10,
    border: int = 4,
    fill_color: str = "black",
    back_color: str = "white",
    logo_path: Optional[str] = None,
    logo_size: Tuple[int, int] = (100, 100),
) -> Image.Image:
    """Generate a PIL Image containing a QR code.

    Args:
        data: The string data to encode in the QR code.
        box_size: Size of each box in pixels.
        border: Border size in boxes.
        fill_color: Color of the QR dots.
        back_color: Background color.
        logo_path: Optional path to an image to overlay at center.
        logo_size: Size for the overlay logo.

    Returns:
        A Pillow Image instance of the generated QR code.
    """

    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H, box_size=box_size, border=border)
    qr.add_data(data)
    qr.make(fit=True)

    img = qr.make_image(fill_color=fill_color, back_color=back_color).convert("RGB")

    if logo_path:
        try:
            logo = Image.open(logo_path)
            logo.thumbnail(logo_size, Image.LANCZOS)
            # calculate position
            pos = ((img.size[0] - logo.size[0]) // 2, (img.size[1] - logo.size[1]) // 2)
            img.paste(logo, pos, mask=logo if logo.mode == "RGBA" else None)
        except FileNotFoundError:
            raise FileNotFoundError(f"Logo file not found: {logo_path}")

    return img


def save_qr_to_file(img: Image.Image, output_path: str) -> None:
    """Save the QR image to a file in PNG format."""
    img.save(output_path, format="PNG")


def qr_to_bytes(img: Image.Image) -> bytes:
    """Return QR image as PNG bytes."""
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()