from PIL import Image, ImageDraw

SIZE = 1024
img = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

# warm orange gradient background
for y in range(SIZE):
    t = y / SIZE
    r = int(251 - 18 * t)
    g = int(146 - 58 * t)
    b = int(60 - 30 * t)
    d.line([(0, y), (SIZE, y)], fill=(r, g, b, 255))

# soft decorative circles
d.ellipse((700, 80, 980, 360), fill=(255, 237, 213, 60))
d.ellipse((-140, 700, 280, 1120), fill=(255, 237, 213, 40))

# awning top
d.rounded_rectangle((230, 250, 794, 350), radius=24, fill=(255, 247, 237, 255))
# scallops
for i, x in enumerate(range(230, 794, 94)):
    d.pieslice((x, 310, x + 94, 404), 0, 180, fill=(255, 247, 237, 255))

# bowl dark navy
d.pieslice((266, 360, 758, 810), 0, 180, fill=(15, 36, 56, 255))
d.rectangle((266, 585, 758, 615), fill=(15, 36, 56, 255))
# rim
d.rounded_rectangle((236, 560, 788, 620), radius=30, fill=(15, 36, 56, 255))

# orange smile
d.arc((395, 565, 629, 720), 20, 160, fill=(249, 115, 22, 255), width=34)
# dot
d.ellipse((690, 214, 754, 278), fill=(253, 230, 138, 255))

# save full-bleed icons
img.save("public/icons/icon-512.png", "PNG")
img.resize((192, 192), Image.LANCZOS).save("public/icons/icon-192.png", "PNG")
img.resize((180, 180), Image.LANCZOS).save("public/icons/apple-touch-icon.png", "PNG")

# rounded standard / favicon (transparent corners)
mask = Image.new("L", (SIZE, SIZE), 0)
ImageDraw.Draw(mask).rounded_rectangle((0, 0, SIZE, SIZE), radius=220, fill=255)
rounded = img.copy()
rounded.putalpha(mask)
rounded.resize((512, 512), Image.LANCZOS).save("public/icons/icon-512-rounded.png", "PNG")
rounded.resize((32, 32), Image.LANCZOS).save("public/favicon.png", "PNG")

# maskable: full bleed with safe padding handled by same artwork
print("icons written")
