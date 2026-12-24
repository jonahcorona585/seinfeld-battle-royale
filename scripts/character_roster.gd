extends RefCounted
class_name CharacterRoster

# Original gameplay profiles for a fan-game roster. Visuals remain original placeholder art.
const CHARACTERS := [
	{"name":"Jerry","role":"Quick-witted survivor","speed":7.4,"health":100,"quip":"This is getting completely out of hand."},
	{"name":"George","role":"Unpredictable tactician","speed":6.8,"health":115,"quip":"I had a plan. It was a good plan."},
	{"name":"Elaine","role":"Agile close-range fighter","speed":7.8,"health":100,"quip":"Move. I have places to be."},
	{"name":"Kramer","role":"Chaotic high-mobility runner","speed":8.8,"health":95,"quip":"I have an idea!" ,"jump":8.4},
	{"name":"Newman","role":"Persistent rival","speed":6.5,"health":120,"quip":"Hello, Jerry."},
	{"name":"Frank Costanza","role":"Heavy defender","speed":5.8,"health":140,"quip":"Serenity now!"},
	{"name":"Estelle Costanza","role":"Sharp-tongued strategist","speed":6.2,"health":110,"quip":"George!" },
	{"name":"Morty Seinfeld","role":"Methodical survivor","speed":6.0,"health":115,"quip":"I know a thing or two."},
	{"name":"Helen Seinfeld","role":"Steady support","speed":6.1,"health":110,"quip":"Be careful out there."},
	{"name":"David Puddy","role":"Powerful close-range fighter","speed":6.6,"health":130,"quip":"Yeah, that's right."},
	{"name":"J. Peterman","role":"Well-equipped explorer","speed":6.7,"health":105,"quip":"A remarkable turn of events."},
	{"name":"The Soup Vendor","role":"Territorial specialist","speed":7.0,"health":100,"quip":"One chance. Make it count."}
]

static func get_character(index: int) -> Dictionary:
	return CHARACTERS[posmod(index, CHARACTERS.size())]

static func get_all() -> Array:
	return CHARACTERS.duplicate(true)
