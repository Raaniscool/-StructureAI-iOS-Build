from PIL import Image, ImageDraw
import json
from pathlib import Path

out = Path("ios/StructureAI/Assets.xcassets/AppIcon.appiconset")
out.mkdir(parents=True, exist_ok=True)
size = 1024
image = Image.new("RGB", (size, size), "#17271e")
draw = ImageDraw.Draw(image)

# Rounded forest-green tile with a quiet sunrise and layered valley.
draw.rounded_rectangle((42, 42, 982, 982), radius=220, fill="#263d2e")
draw.ellipse((690, 150, 850, 310), fill="#e7c77d")
draw.polygon([(70, 650), (300, 390), (455, 565), (640, 355), (950, 680), (950, 910), (70, 910)], fill="#6e8b55")
draw.polygon([(70, 735), (320, 535), (500, 690), (735, 485), (950, 700), (950, 910), (70, 910)], fill="#3e6543")
draw.polygon([(70, 820), (330, 675), (525, 790), (760, 630), (950, 790), (950, 910), (70, 910)], fill="#294a36")
# A simple evergreen silhouette, not a Minecraft block/tree clone.
draw.rectangle((488, 650, 536, 835), fill="#8a6244")
draw.polygon([(512, 330), (380, 545), (438, 545), (345, 680), (679, 680), (586, 545), (644, 545)], fill="#c2d28a")
draw.polygon([(512, 425), (420, 580), (464, 580), (395, 650), (629, 650), (560, 580), (604, 580)], fill="#d2dfa0")
draw.rectangle((495, 665, 529, 825), fill="#a4774e")
image.save(out / "AppIcon.png", format="PNG", optimize=True)

contents = {
    "images": [
        {"filename": "AppIcon.png", "idiom": "universal", "platform": "ios", "size": "1024x1024"}
    ],
    "info": {"author": "xcode", "version": 1}
}
(out / "Contents.json").write_text(json.dumps(contents, indent=2) + "\n", encoding="utf-8")
print(f"Generated {out / 'AppIcon.png'}")
