"""Common groceries, so the app can fill in the category, the unit and about how long each one keeps.

Shelf life is on the short side on purpose, for a whole, fresh item kept the usual way at home (most in a fridge;
onions, potatoes, dry goods and similar on a shelf). A date printed on a packet always wins.
Sources: Texas A&M AgriLife Extension, "Safe Home Food Storage" and "Safe Storage of Fresh Fruits and Vegetables" (E-200),
Minnesota Department of Health cold storage chart, and USDA FSIS for meat and fish.
Items marked "ours" are not in those guides. They are our own cautious estimates, for the team to check.
Feature 6 moves this list into the ingredients table.
"""
from .contracts import KnownGrocery


def g(name: str, other_names: str, category: str, unit: str, days: int, unit_label: str | None = None) -> KnownGrocery:
    names = [n.strip() for n in other_names.split(",") if n.strip()]
    return KnownGrocery(name=name, other_names=names, category=category, unit=unit, unit_label=unit_label, shelf_life_days=days)


GROCERIES = [
    g("Tomatoes", "tomato, thakkali, tamatar", "vegetables", "g", 3),
    g("Onions", "onion, vengayam, pyaz", "vegetables", "g", 14),
    g("Small onions", "shallots, chinna vengayam, sambar onion", "vegetables", "g", 14),
    g("Potatoes", "potato, urulaikizhangu, aloo", "vegetables", "g", 7),
    g("Carrots", "carrot, gajar", "vegetables", "g", 7),
    g("Beetroot", "beetroots, beets, chukandar", "vegetables", "g", 7),
    g("Radish", "radishes, mullangi, mooli", "vegetables", "g", 7),
    g("Beans", "green beans, french beans", "vegetables", "g", 3),
    g("Lady's finger", "ladies finger, okra, vendakkai, bhindi", "vegetables", "g", 2),
    g("Brinjal", "eggplant, kathirikai, baingan", "vegetables", "g", 3),  # ours
    g("Cabbage", "muttaikose, patta gobi", "vegetables", "g", 7),
    g("Cauliflower", "phool gobi", "vegetables", "g", 4),  # ours
    g("Capsicum", "bell pepper, kudaimilagai, shimla mirch", "vegetables", "g", 5),
    g("Cucumber", "cucumbers, vellarikkai, kheera", "vegetables", "g", 4),  # ours
    g("Drumstick", "drumsticks, murungakkai", "vegetables", "piece", 4),  # ours
    g("Bottle gourd", "suraikkai, lauki", "vegetables", "g", 5),  # ours
    g("Bitter gourd", "pavakkai, karela", "vegetables", "g", 3),  # ours
    g("Pumpkin", "poosanikai, kaddu", "vegetables", "g", 5),  # ours, usually bought cut
    g("Mushrooms", "mushroom, kaalan", "vegetables", "g", 1),
    g("Green peas", "peas, pachai pattani, matar", "vegetables", "g", 3),
    g("Sweet corn", "corn, makka cholam", "vegetables", "piece", 1),
    g("Spinach", "palak, pasalai keerai", "vegetables", "piece", 2, "bunch"),
    g("Keerai", "greens, arai keerai, mulai keerai", "vegetables", "piece", 2, "bunch"),
    g("Coriander", "coriander leaves, kothamalli, dhaniya patta", "vegetables", "piece", 3, "bunch"),
    g("Mint", "mint leaves, pudina", "vegetables", "piece", 3, "bunch"),
    g("Curry leaves", "karuveppilai, kadi patta", "vegetables", "piece", 4, "bunch"),  # ours
    g("Green chillies", "green chilli, green chili, pachai milagai, hari mirch", "vegetables", "g", 7),
    g("Ginger", "inji, adrak", "vegetables", "g", 14),  # ours
    g("Garlic", "poondu, lahsun", "vegetables", "g", 21),  # ours
    g("Coconut", "thengai, nariyal", "vegetables", "piece", 7),  # ours, whole
    g("Bananas", "banana, vazhaipazham, kela", "fruits", "piece", 2),
    g("Apples", "apple, seb", "fruits", "piece", 14),
    g("Oranges", "orange, santra", "fruits", "piece", 7),
    g("Lemons", "lemon, lime, elumichai, nimbu", "fruits", "piece", 10),
    g("Grapes", "dratchai, angoor", "fruits", "g", 3),
    g("Mangoes", "mango, mambazham, aam", "fruits", "piece", 3),
    g("Papaya", "pappali, papita", "fruits", "piece", 3),
    g("Guava", "guavas, koyya, amrood", "fruits", "piece", 3),  # ours
    g("Pomegranate", "mathulai, anar", "fruits", "piece", 10),  # ours
    g("Milk", "paal, doodh", "dairy_eggs", "ml", 2),  # ours, for a pouch
    g("Curd", "yogurt, yoghurt, thayir, dahi", "dairy_eggs", "g", 5),
    g("Buttermilk", "mor, chaas", "dairy_eggs", "ml", 2),  # ours
    g("Paneer", "cottage cheese", "dairy_eggs", "g", 3),  # ours
    g("Butter", "vennai, makhan", "dairy_eggs", "g", 14),
    g("Cheese", "cheese slices", "dairy_eggs", "g", 10),
    g("Ghee", "nei", "spices_oils", "ml", 90),  # ours
    g("Eggs", "egg, muttai, anda", "dairy_eggs", "piece", 14),
    g("Rice", "arisi, chawal", "grains_dal", "g", 180),
    g("Wheat flour", "atta, godhumai maavu", "grains_dal", "g", 90),
    g("Rava", "sooji, semolina, suji", "grains_dal", "g", 90),
    g("Poha", "aval, flattened rice", "grains_dal", "g", 90),
    g("Oats", "", "grains_dal", "g", 90),
    g("Toor dal", "thuvaram paruppu, arhar dal", "grains_dal", "g", 180),
    g("Moong dal", "paasi paruppu", "grains_dal", "g", 180),
    g("Urad dal", "ulundhu, ulutham paruppu", "grains_dal", "g", 180),
    g("Chana dal", "kadalai paruppu", "grains_dal", "g", 180),
    g("Chickpeas", "kondakadalai, kabuli chana", "grains_dal", "g", 180),
    g("Vermicelli", "semiya", "grains_dal", "g", 180),
    g("Dosa batter", "idli batter, idli dosa batter, dosa maavu, idli maavu", "grains_dal", "g", 3),  # ours
    g("Chicken", "kozhi", "meat_fish", "g", 1),
    g("Mutton", "aattu kari, goat", "meat_fish", "g", 2),
    g("Fish", "meen, machli", "meat_fish", "g", 1),
    g("Prawns", "prawn, shrimp, eral, jhinga", "meat_fish", "g", 1),
    g("Bread", "loaf of bread", "snacks", "piece", 3, "packet"),
    g("Biscuits", "biscuit, cookies", "snacks", "piece", 60, "packet"),  # ours
    g("Noodles", "instant noodles, maggi", "snacks", "piece", 180, "packet"),
    g("Peanuts", "groundnuts, verkadalai, moongphali", "snacks", "g", 60),  # ours
    g("Cooking oil", "oil, sunflower oil, groundnut oil, gingelly oil, ennai", "spices_oils", "ml", 180),
    g("Salt", "uppu, namak", "spices_oils", "g", 365),
    g("Sugar", "sakkarai, cheeni", "spices_oils", "g", 365),
    g("Jaggery", "vellam, gur", "spices_oils", "g", 180),  # ours
    g("Chilli powder", "red chilli powder, milagai thool, lal mirch powder", "spices_oils", "g", 180),
    g("Turmeric powder", "turmeric, manjal thool, haldi", "spices_oils", "g", 180),
    g("Sambar powder", "sambar podi", "spices_oils", "g", 180),
    g("Mustard seeds", "kadugu, rai", "spices_oils", "g", 365),
    g("Cumin seeds", "cumin, jeeragam, jeera", "spices_oils", "g", 365),
    g("Pepper", "black pepper, milagu, kali mirch", "spices_oils", "g", 365),
    g("Tamarind", "puli, imli", "spices_oils", "g", 180),  # ours
    g("Tea powder", "tea, chai patti", "other", "g", 180),
    g("Coffee powder", "coffee", "other", "g", 60),
]
