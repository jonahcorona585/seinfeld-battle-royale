extends Node3D

const PLAYER_SCRIPT = preload("res://scripts/player.gd")
const BOT_SCRIPT = preload("res://scripts/bot.gd")
const ROSTER = preload("res://scripts/character_roster.gd")

var player: ShowdownPlayer
var hud: CanvasLayer
var health_bar: ProgressBar
var ammo_label: Label
var status_label: Label
var eliminations := 0
var remaining := 12
var match_time := 0.0
var storm_radius := 115.0
var storm_timer := 0.0
var rng := RandomNumberGenerator.new()

func _ready() -> void:
	rng.randomize()
	_setup_environment()
	_build_city()
	_spawn_player()
	_spawn_rivals()
	_build_hud()
	_update_hud()

func _process(delta: float) -> void:
	match_time += delta
	storm_timer += delta
	if storm_timer > 18.0:
		storm_timer = 0.0
		storm_radius = maxf(24.0, storm_radius - 7.0)
		_set_status("THE STORM IS CLOSING — GET TO THE SAFE ZONE!")
	if is_instance_valid(player) and Vector2(player.global_position.x, player.global_position.z).length() > storm_radius:
		player.take_damage(5.0 * delta)
	if is_instance_valid(player):
		_update_hud()

func _setup_environment() -> void:
	var world_env := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = Sky.new()
	env.sky.sky_material = ProceduralSkyMaterial.new()
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.66, 0.72, 0.84)
	env.ambient_light_energy = 0.7
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	world_env.environment = env
	add_child(world_env)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48, -32, 0)
	sun.light_energy = 1.15
	sun.shadow_enabled = true
	add_child(sun)

func _mat(color: Color, roughness := 0.88) -> StandardMaterial3D:
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	material.roughness = roughness
	return material

func _box(parent: Node3D, size: Vector3, pos: Vector3, material: Material, collision := false) -> MeshInstance3D:
	var mesh_instance := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = size
	mesh_instance.mesh = mesh
	mesh_instance.position = pos
	mesh_instance.material_override = material
	parent.add_child(mesh_instance)
	if collision:
		var body := StaticBody3D.new()
		var shape := CollisionShape3D.new()
		var box_shape := BoxShape3D.new()
		box_shape.size = size
		shape.shape = box_shape
		body.position = pos
		body.add_child(shape)
		parent.add_child(body)
	return mesh_instance

func _build_city() -> void:
	_box(self, Vector3(260, 1, 260), Vector3(0, -0.55, 0), _mat(Color(0.24, 0.27, 0.28)), true)
	var road_mat := _mat(Color(0.105, 0.12, 0.14))
	var sidewalk_mat := _mat(Color(0.48, 0.48, 0.45))
	var line_mat := _mat(Color(0.88, 0.78, 0.39))
	for road in range(-100, 101, 40):
		_box(self, Vector3(13, 0.08, 260), Vector3(road, 0.02, 0), road_mat)
		_box(self, Vector3(260, 0.08, 13), Vector3(0, 0.025, road), road_mat)
		for offset in range(-110, 111, 14):
			_box(self, Vector3(0.35, 0.035, 4.5), Vector3(road, 0.09, offset), line_mat)
			_box(self, Vector3(4.5, 0.035, 0.35), Vector3(offset, 0.09, road), line_mat)
	for gx in range(-3, 4):
		for gz in range(-3, 4):
			if gx == 0 and gz == 0:
				continue
			var center := Vector3(gx * 40.0 + 20.0, 0, gz * 40.0 + 20.0)
			_box(self, Vector3(23, 0.35, 23), center + Vector3(0, 0.12, 0), sidewalk_mat)
			_build_building(center, gx, gz)
	_build_landmarks()

func _build_building(center: Vector3, gx: int, gz: int) -> void:
	var palette := [Color(0.57,0.43,0.32), Color(0.39,0.46,0.52), Color(0.66,0.59,0.46), Color(0.34,0.36,0.39), Color(0.55,0.48,0.43)]
	var height := rng.randf_range(12.0, 34.0)
	if absf(gx) == 3 or absf(gz) == 3:
		height *= 1.35
	var width := rng.randf_range(13.0, 20.0)
	var depth := rng.randf_range(13.0, 20.0)
	var building := _box(self, Vector3(width, height, depth), center + Vector3(0, height * 0.5 + 0.35, 0), _mat(palette[rng.randi_range(0, palette.size()-1)]), true)
	var window_mat := _mat(Color(0.19, 0.32, 0.43), 0.32)
	var floors := int(height / 3.2)
	for floor_index in range(floors):
		for side in [-1, 1]:
			for window_index in range(3):
				var x := center.x + (float(window_index) - 1.0) * (width / 3.5)
				var z := center.z + side * (depth * 0.5 + 0.015)
				_box(self, Vector3(1.35, 1.5, 0.06), Vector3(x, 1.7 + floor_index * 3.0, z), window_mat)
	_box(self, Vector3(width + 0.8, 0.65, depth + 0.8), center + Vector3(0, height + 0.65, 0), _mat(Color(0.24,0.22,0.21)))

func _build_landmarks() -> void:
	_build_sign_building(Vector3(-20, 0, -20), "MONK'S CAFE", Color(0.78,0.25,0.12))
	_build_sign_building(Vector3(20, 0, 20), "JERRY'S APARTMENT", Color(0.16,0.38,0.72))
	_build_sign_building(Vector3(-20, 0, 60), "BODEGA", Color(0.18,0.55,0.35))

func _build_sign_building(pos: Vector3, sign_text: String, color: Color) -> void:
	_box(self, Vector3(16, 8, 13), pos + Vector3(0, 4.35, 0), _mat(Color(0.67,0.59,0.48)), true)
	_box(self, Vector3(13, 1.7, 0.35), pos + Vector3(0, 7.1, -6.7), _mat(color))
	var label := Label3D.new()
	label.text = sign_text
	label.font_size = 44
	label.pixel_size = 0.009
	label.position = pos + Vector3(0, 7.1, -6.48)
	label.modulate = Color.WHITE
	add_child(label)

func _spawn_player() -> void:
	player = PLAYER_SCRIPT.new()
	player.name = "Player"
	player.position = Vector3(0, 2, 0)
	add_child(player)
	player.health_changed.connect(_on_health_changed)
	player.eliminated.connect(_on_player_eliminated)

func _spawn_rivals() -> void:
	for i in range(remaining):
		var rival: RivalCharacter = BOT_SCRIPT.new()
		var profile: Dictionary = ROSTER.get_character(i + 1)
		rival.name = str(profile.name)
		rival.character_name = str(profile.name)
		rival.move_speed = float(profile.speed)
		rival.health = float(profile.health)
		var angle := TAU * float(i) / float(remaining)
		var distance := rng.randf_range(38.0, 82.0)
		rival.position = Vector3(cos(angle) * distance, 1.0, sin(angle) * distance)
		rival.target = player
		add_child(rival)
		rival.defeated.connect(_on_rival_defeated)

func _build_hud() -> void:
	hud = CanvasLayer.new()
	add_child(hud)
	var panel := ColorRect.new()
	panel.color = Color(0.025, 0.04, 0.07, 0.78)
	panel.position = Vector2(22, 22)
	panel.size = Vector2(310, 116)
	hud.add_child(panel)
	var title := Label.new()
	title.text = "NEW YORK SHOWDOWN"
	title.position = Vector2(16, 10)
	title.add_theme_font_size_override("font_size", 20)
	panel.add_child(title)
	health_bar = ProgressBar.new()
	health_bar.position = Vector2(16, 45)
	health_bar.size = Vector2(275, 18)
	health_bar.max_value = 100
	panel.add_child(health_bar)
	ammo_label = Label.new()
	ammo_label.position = Vector2(16, 73)
	ammo_label.add_theme_font_size_override("font_size", 17)
	panel.add_child(ammo_label)
	status_label = Label.new()
	status_label.position = Vector2(0, 28)
	status_label.size = Vector2(1280, 50)
	status_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	status_label.add_theme_font_size_override("font_size", 25)
	hud.add_child(status_label)
	var controls := Label.new()
	controls.text = "WASD MOVE  •  SHIFT SPRINT  •  SPACE JUMP  •  MOUSE AIM  •  CLICK FIRE  •  R RELOAD  •  ESC CURSOR"
	controls.position = Vector2(20, 680)
	controls.add_theme_font_size_override("font_size", 13)
	hud.add_child(controls)

func _update_hud() -> void:
	if not is_instance_valid(hud):
		return
	if is_instance_valid(player):
		health_bar.value = player.health
		ammo_label.text = "AMMO  %02d / %03d     ELIMS  %02d     RIVALS  %02d" % [player.ammo, player.reserve_ammo, eliminations, remaining]

func _on_health_changed(value: float) -> void:
	if is_instance_valid(health_bar):
		health_bar.value = value

func _on_rival_defeated() -> void:
	eliminations += 1
	remaining = maxi(0, remaining - 1)
	_set_status("ELIMINATION!")
	_update_hud()

func _on_player_eliminated() -> void:
	_set_status("ELIMINATED — PRESS F5 TO DROP AGAIN")

func _set_status(message: String) -> void:
	if is_instance_valid(status_label):
		status_label.text = message
