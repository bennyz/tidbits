#!/usr/bin/env python3
"""
Simple script to create basic PNG icons for the Tidbits extension.
Requires PIL/Pillow: pip install Pillow
"""

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    print("PIL/Pillow not installed. Install it with: pip install Pillow")
    print("Or create your own icons manually:")
    print("  - icons/icon-48.png (48x48 pixels)")
    print("  - icons/icon-96.png (96x96 pixels)")
    exit(1)

def create_icon(size, filename):
    # Create image with gradient-like background
    img = Image.new('RGB', (size, size), color='#667eea')
    draw = ImageDraw.Draw(img)

    # Draw a simple book icon
    book_size = int(size * 0.6)
    x = (size - book_size) // 2
    y = (size - book_size) // 2

    # Book body (white)
    draw.rectangle([x, y, x + book_size, y + book_size], fill='white')

    # Book spine (purple)
    spine_width = int(book_size * 0.15)
    draw.rectangle([x, y, x + spine_width, y + book_size], fill='#764ba2')

    # Draw some lines to represent pages
    page_margin = int(book_size * 0.25)
    page_width = int(book_size * 0.5)
    line_height = int(book_size * 0.08)

    for i in range(3):
        y_pos = y + page_margin + (i * int(book_size * 0.15))
        draw.rectangle(
            [x + page_margin, y_pos, x + page_margin + page_width, y_pos + line_height],
            fill='#e0e0e0'
        )

    img.save(filename)
    print(f"Created {filename}")

if __name__ == '__main__':
    create_icon(48, 'icons/icon-48.png')
    create_icon(96, 'icons/icon-96.png')
    print("\nIcons created successfully!")
