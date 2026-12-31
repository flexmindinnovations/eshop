"""Sample catalogue for local development. All brands and products are made up.

Prices are in rupees here because they are easier to read. The seed script stores paise.
"""

from dataclasses import dataclass

from app.catalog.models import ProductStatus


@dataclass(frozen=True)
class SampleCategory:
    slug: str
    name: str
    description: str
    parent_slug: str | None = None


@dataclass(frozen=True)
class SampleVariant:
    sku: str
    options: dict[str, str]
    price_rupees: int
    stock: int
    # The earlier price, when the variant is on sale.
    compare_at_rupees: int | None = None


@dataclass(frozen=True)
class SampleProduct:
    slug: str
    name: str
    brand: str
    category_slug: str
    description: str
    variants: list[SampleVariant]
    status: ProductStatus = ProductStatus.ACTIVE


# Parents come before their children.
CATEGORIES = [
    SampleCategory("clothing", "Clothing", "Everyday wear for warm days and cool evenings."),
    SampleCategory("footwear", "Footwear", "Shoes and sandals for work, walks and weekends."),
    SampleCategory("home-kitchen", "Home & Kitchen", "Useful things for cooking and living."),
    SampleCategory("electronics", "Electronics", "Audio, charging and desk accessories."),
    SampleCategory("mens-clothing", "Men", "Shirts, kurtas and trousers for men.", "clothing"),
    SampleCategory("womens-clothing", "Women", "Kurtas, tops and sarees for women.", "clothing"),
    SampleCategory("casual-shoes", "Casual Shoes", "Sneakers and slip-ons.", "footwear"),
    SampleCategory("sandals", "Sandals", "Open footwear for hot weather.", "footwear"),
    SampleCategory("cookware", "Cookware", "Pans, pots and kadhais.", "home-kitchen"),
    SampleCategory("bedding", "Bedding", "Bedsheets, quilts and pillows.", "home-kitchen"),
    SampleCategory("audio", "Audio", "Headphones, earbuds and speakers.", "electronics"),
    SampleCategory("accessories", "Accessories", "Chargers, cables and stands.", "electronics"),
]

PRODUCTS = [
    # ---------- Men ----------
    SampleProduct(
        slug="linen-blend-casual-shirt",
        name="Linen-Blend Casual Shirt",
        brand="Ruhaan & Co",
        category_slug="mens-clothing",
        description=(
            "A breathable shirt in 55% linen and 45% cotton, with a button-down collar and a "
            "chest pocket. Regular fit. Machine wash cold."
        ),
        variants=[
            SampleVariant("RUH-LIN-WHT-M", {"Colour": "White", "Size": "M"}, 1499, 32, 1999),
            SampleVariant("RUH-LIN-WHT-L", {"Colour": "White", "Size": "L"}, 1499, 27, 1999),
            SampleVariant("RUH-LIN-SKY-M", {"Colour": "Sky Blue", "Size": "M"}, 1499, 18, 1999),
            SampleVariant("RUH-LIN-SKY-L", {"Colour": "Sky Blue", "Size": "L"}, 1499, 0, 1999),
        ],
    ),
    SampleProduct(
        slug="handloom-cotton-kurta",
        name="Handloom Cotton Kurta",
        brand="Tarini Weaves",
        category_slug="mens-clothing",
        description=(
            "A knee-length kurta in handloom cotton with a mandarin collar and side pockets. "
            "Small variations in the weave are normal. Hand wash separately."
        ),
        variants=[
            SampleVariant("TAR-KUR-IND-M", {"Colour": "Indigo", "Size": "M"}, 1299, 40),
            SampleVariant("TAR-KUR-IND-L", {"Colour": "Indigo", "Size": "L"}, 1299, 36),
            SampleVariant("TAR-KUR-IND-XL", {"Colour": "Indigo", "Size": "XL"}, 1299, 12),
        ],
    ),
    SampleProduct(
        slug="stretch-cotton-chinos",
        name="Stretch Cotton Chinos",
        brand="Ruhaan & Co",
        category_slug="mens-clothing",
        description=(
            "Slim-tapered chinos in 98% cotton and 2% elastane, with four pockets and a zip fly. "
            "Machine wash cold and dry in the shade."
        ),
        variants=[
            SampleVariant("RUH-CHI-KHA-32", {"Colour": "Khaki", "Waist": "32"}, 1799, 22),
            SampleVariant("RUH-CHI-KHA-34", {"Colour": "Khaki", "Waist": "34"}, 1799, 25),
            SampleVariant("RUH-CHI-NVY-32", {"Colour": "Navy", "Waist": "32"}, 1799, 16),
            SampleVariant("RUH-CHI-NVY-34", {"Colour": "Navy", "Waist": "34"}, 1799, 3),
        ],
    ),
    # ---------- Women ----------
    SampleProduct(
        slug="block-print-a-line-kurta",
        name="Block-Print A-Line Kurta",
        brand="Tarini Weaves",
        category_slug="womens-clothing",
        description=(
            "An A-line cotton kurta with a hand block-printed floral pattern, three-quarter "
            "sleeves and a round neck. Wash separately for the first few washes."
        ),
        variants=[
            SampleVariant("TAR-ALN-RST-S", {"Colour": "Rust", "Size": "S"}, 1599, 20, 2199),
            SampleVariant("TAR-ALN-RST-M", {"Colour": "Rust", "Size": "M"}, 1599, 28, 2199),
            SampleVariant("TAR-ALN-RST-L", {"Colour": "Rust", "Size": "L"}, 1599, 14, 2199),
        ],
    ),
    SampleProduct(
        slug="chanderi-silk-cotton-saree",
        name="Chanderi Silk-Cotton Saree",
        brand="Tarini Weaves",
        category_slug="womens-clothing",
        description=(
            "A lightweight silk-cotton saree with a woven zari border. 5.5 metres long, with a "
            "0.8 metre unstitched blouse piece. Dry clean only."
        ),
        variants=[
            SampleVariant("TAR-CHA-EMR", {"Colour": "Emerald"}, 4999, 8),
            SampleVariant("TAR-CHA-MAR", {"Colour": "Maroon"}, 4999, 5),
        ],
    ),
    SampleProduct(
        slug="relaxed-rayon-top",
        name="Relaxed Rayon Top",
        brand="Ruhaan & Co",
        category_slug="womens-clothing",
        description=(
            "A soft rayon top with a V-neck, short sleeves and a relaxed fit that works tucked "
            "or loose. Machine wash cold on a gentle cycle."
        ),
        variants=[
            SampleVariant("RUH-RAY-OLV-S", {"Colour": "Olive", "Size": "S"}, 899, 45),
            SampleVariant("RUH-RAY-OLV-M", {"Colour": "Olive", "Size": "M"}, 899, 50),
            SampleVariant("RUH-RAY-BLK-S", {"Colour": "Black", "Size": "S"}, 899, 38),
            SampleVariant("RUH-RAY-BLK-M", {"Colour": "Black", "Size": "M"}, 899, 41),
        ],
    ),
    # ---------- Casual shoes ----------
    SampleProduct(
        slug="everyday-canvas-sneakers",
        name="Everyday Canvas Sneakers",
        brand="Terrafoot",
        category_slug="casual-shoes",
        description=(
            "Low-top canvas sneakers with a cushioned insole and a non-marking rubber sole. "
            "True to size. Wipe clean with a damp cloth."
        ),
        variants=[
            SampleVariant("TER-CAN-WHT-7", {"Colour": "White", "UK Size": "7"}, 1899, 15, 2499),
            SampleVariant("TER-CAN-WHT-8", {"Colour": "White", "UK Size": "8"}, 1899, 24, 2499),
            SampleVariant("TER-CAN-WHT-9", {"Colour": "White", "UK Size": "9"}, 1899, 19, 2499),
        ],
    ),
    SampleProduct(
        slug="knit-slip-on-shoes",
        name="Knit Slip-On Shoes",
        brand="Terrafoot",
        category_slug="casual-shoes",
        description=(
            "Laceless shoes with a stretch-knit upper and a light EVA sole. About 210 g per shoe "
            "in UK 8. Hand wash and air dry."
        ),
        variants=[
            SampleVariant("TER-KNI-GRY-7", {"Colour": "Grey", "UK Size": "7"}, 2299, 11),
            SampleVariant("TER-KNI-GRY-8", {"Colour": "Grey", "UK Size": "8"}, 2299, 17),
            SampleVariant("TER-KNI-GRY-9", {"Colour": "Grey", "UK Size": "9"}, 2299, 2),
        ],
    ),
    # ---------- Sandals ----------
    SampleProduct(
        slug="leather-kolhapuri-sandals",
        name="Leather Kolhapuri Sandals",
        brand="Terrafoot",
        category_slug="sandals",
        description=(
            "Hand-stitched leather sandals with a braided strap and a toe loop. The leather "
            "softens with wear. Keep dry."
        ),
        variants=[
            SampleVariant("TER-KOL-TAN-6", {"Colour": "Tan", "UK Size": "6"}, 1699, 13),
            SampleVariant("TER-KOL-TAN-7", {"Colour": "Tan", "UK Size": "7"}, 1699, 21),
            SampleVariant("TER-KOL-TAN-8", {"Colour": "Tan", "UK Size": "8"}, 1699, 18),
        ],
    ),
    SampleProduct(
        slug="trail-strap-sandals",
        name="Trail Strap Sandals",
        brand="Terrafoot",
        category_slug="sandals",
        description=(
            "Outdoor sandals with three adjustable straps and a deep-grip rubber sole. "
            "Quick drying, so they suit monsoon walks."
        ),
        variants=[
            SampleVariant("TER-TRL-BLK-8", {"Colour": "Black", "UK Size": "8"}, 1999, 0),
            SampleVariant("TER-TRL-BLK-9", {"Colour": "Black", "UK Size": "9"}, 1999, 0),
        ],
    ),
    # ---------- Cookware ----------
    SampleProduct(
        slug="pre-seasoned-cast-iron-kadhai",
        name="Pre-Seasoned Cast Iron Kadhai",
        brand="Kiran Kitchen",
        category_slug="cookware",
        description=(
            "A heavy cast iron kadhai with two handles, ready to use on gas and induction. "
            "Rinse with warm water, dry at once and rub with a little oil."
        ),
        variants=[
            SampleVariant("KIR-KAD-24", {"Diameter": "24 cm"}, 1649, 30, 2100),
            SampleVariant("KIR-KAD-28", {"Diameter": "28 cm"}, 2149, 16, 2700),
        ],
    ),
    SampleProduct(
        slug="triply-stainless-steel-saucepan",
        name="Triply Stainless Steel Saucepan",
        brand="Kiran Kitchen",
        category_slug="cookware",
        description=(
            "A saucepan with an aluminium core between two layers of steel, so milk and sauces "
            "heat evenly. Comes with a lid. Works on gas and induction."
        ),
        variants=[
            SampleVariant("KIR-SAU-15", {"Capacity": "1.5 L"}, 1399, 26),
            SampleVariant("KIR-SAU-22", {"Capacity": "2.2 L"}, 1749, 19),
        ],
    ),
    SampleProduct(
        slug="cast-iron-dosa-tawa",
        name="Cast Iron Dosa Tawa",
        brand="Kiran Kitchen",
        category_slug="cookware",
        description=(
            "A flat 30 cm tawa for dosas, chapatis and parathas. Pre-seasoned with vegetable oil. "
            "Do not use soap or a dishwasher."
        ),
        variants=[SampleVariant("KIR-TAW-30", {"Diameter": "30 cm"}, 1249, 34)],
    ),
    # ---------- Bedding ----------
    SampleProduct(
        slug="cotton-percale-bedsheet-set",
        name="Cotton Percale Bedsheet Set",
        brand="Palash Living",
        category_slug="bedding",
        description=(
            "A crisp 200 thread count cotton set with one flat sheet and matching pillow covers. "
            "Machine wash warm."
        ),
        variants=[
            SampleVariant("PAL-PER-IVO-D", {"Colour": "Ivory", "Size": "Double"}, 1999, 23, 2799),
            SampleVariant("PAL-PER-IVO-K", {"Colour": "Ivory", "Size": "King"}, 2499, 14, 3299),
            SampleVariant("PAL-PER-SAG-D", {"Colour": "Sage", "Size": "Double"}, 1999, 9, 2799),
            SampleVariant("PAL-PER-SAG-K", {"Colour": "Sage", "Size": "King"}, 2499, 6, 3299),
        ],
    ),
    SampleProduct(
        slug="jaipuri-reversible-cotton-quilt",
        name="Jaipuri Reversible Cotton Quilt",
        brand="Palash Living",
        category_slug="bedding",
        description=(
            "A light quilt with a cotton cover and cotton fill, printed on both sides. "
            "Suits air-conditioned rooms and mild winters."
        ),
        variants=[
            SampleVariant("PAL-QUI-BLU-S", {"Colour": "Blue", "Size": "Single"}, 1899, 12),
            SampleVariant("PAL-QUI-BLU-D", {"Colour": "Blue", "Size": "Double"}, 2899, 10),
        ],
    ),
    SampleProduct(
        slug="microfibre-pillow-pair",
        name="Microfibre Pillow, Pack of 2",
        brand="Palash Living",
        category_slug="bedding",
        description=(
            "Two medium-soft pillows, 43 x 69 cm each, with a hypoallergenic microfibre fill. "
            "Hand wash and dry in the sun."
        ),
        variants=[SampleVariant("PAL-PIL-2PK", {"Pack": "2 pillows"}, 999, 60)],
    ),
    # ---------- Audio ----------
    SampleProduct(
        slug="wireless-noise-cancelling-headphones",
        name="Wireless Noise-Cancelling Headphones",
        brand="Voltera",
        category_slug="audio",
        description=(
            "Over-ear headphones with active noise cancelling, Bluetooth 5.3 and up to 40 hours "
            "of playback. Charges over USB-C. Folds flat into the included case."
        ),
        variants=[
            SampleVariant("VOL-HPH-BLK", {"Colour": "Black"}, 7999, 25, 9999),
            SampleVariant("VOL-HPH-SND", {"Colour": "Sand"}, 7999, 11, 9999),
        ],
    ),
    SampleProduct(
        slug="true-wireless-earbuds",
        name="True Wireless Earbuds",
        brand="Voltera",
        category_slug="audio",
        description=(
            "Compact earbuds with touch controls and an IPX4 splash rating. Up to 6 hours per "
            "charge and 24 hours with the case. Three ear tip sizes included."
        ),
        variants=[
            SampleVariant("VOL-EAR-BLK", {"Colour": "Black"}, 2499, 70),
            SampleVariant("VOL-EAR-WHT", {"Colour": "White"}, 2499, 4),
        ],
    ),
    SampleProduct(
        slug="portable-bluetooth-speaker",
        name="Portable Bluetooth Speaker",
        brand="Voltera",
        category_slug="audio",
        description=(
            "A 20 W speaker with an IP67 dust and water rating and up to 12 hours of playback. "
            "Pair two for stereo sound."
        ),
        variants=[
            SampleVariant("VOL-SPK-TEA", {"Colour": "Teal"}, 3499, 20),
            SampleVariant("VOL-SPK-CHA", {"Colour": "Charcoal"}, 3499, 22),
        ],
    ),
    # ---------- Accessories ----------
    SampleProduct(
        slug="65w-gan-wall-charger",
        name="65 W GaN Wall Charger",
        brand="Voltera",
        category_slug="accessories",
        description=(
            "A compact charger with two USB-C ports and one USB-A port. Charges a laptop at up "
            "to 65 W, or three devices together at lower power. Indian plug."
        ),
        variants=[SampleVariant("VOL-GAN-65", {"Power": "65 W"}, 2799, 48, 3499)],
    ),
    SampleProduct(
        slug="braided-usb-c-cable",
        name="Braided USB-C to USB-C Cable",
        brand="Voltera",
        category_slug="accessories",
        description="A nylon-braided cable for charging at up to 100 W and USB 2.0 data transfer.",
        variants=[
            SampleVariant("VOL-CBL-1M", {"Length": "1 m"}, 499, 120),
            SampleVariant("VOL-CBL-2M", {"Length": "2 m"}, 699, 95),
        ],
    ),
    SampleProduct(
        slug="adjustable-laptop-stand",
        name="Adjustable Aluminium Laptop Stand",
        brand="Voltera",
        category_slug="accessories",
        description=(
            "A folding stand with six height settings and silicone pads. Holds laptops from 11 "
            "to 16 inches."
        ),
        variants=[
            SampleVariant("VOL-STD-SLV", {"Colour": "Silver"}, 1899, 33),
            SampleVariant("VOL-STD-GRY", {"Colour": "Space Grey"}, 1899, 29),
        ],
    ),
    # A draft, so there is one product that shoppers must not see.
    SampleProduct(
        slug="magnetic-wireless-charging-pad",
        name="Magnetic Wireless Charging Pad",
        brand="Voltera",
        category_slug="accessories",
        description="A 15 W magnetic charging pad with a 1.5 metre USB-C cable.",
        variants=[SampleVariant("VOL-PAD-15", {"Power": "15 W"}, 1999, 0)],
        status=ProductStatus.DRAFT,
    ),
]
