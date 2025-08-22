import click

from ai_qr_generator import generate_qr, save_qr_to_file


@click.command()
@click.argument("data")
@click.option("--output", "output_path", default="qr.png", help="Output PNG file path.")
@click.option("--box-size", default=10, type=int, help="Box size in pixels.")
@click.option("--border", default=4, type=int, help="Border size in boxes.")
@click.option("--fill-color", default="black", help="QR code color.")
@click.option("--back-color", default="white", help="Background color.")
@click.option("--logo", "logo_path", default=None, help="Optional logo image path to embed.")
@click.option("--logo-size", nargs=2, type=int, default=(100, 100), help="Logo size width height.")

def cli(
    data: str,
    output_path: str,
    box_size: int,
    border: int,
    fill_color: str,
    back_color: str,
    logo_path: str,
    logo_size: tuple[int, int],
):
    """Generate a QR code from DATA and save to OUTPUT."""
    img = generate_qr(
        data,
        box_size=box_size,
        border=border,
        fill_color=fill_color,
        back_color=back_color,
        logo_path=logo_path,
        logo_size=logo_size,
    )
    save_qr_to_file(img, output_path)
    click.echo(f"QR code saved to {output_path}")


if __name__ == "__main__":
    cli()