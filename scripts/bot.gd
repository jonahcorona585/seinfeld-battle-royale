extends CharacterBody3D
class_name RivalCharacter

signal defeated

var target: Node3D
var character_name := "Rival"
var health := 100.0
var move_speed := 4.0
var attack_timer := 0.0
var body_mesh: MeshInstance3D

func _ready() -> void:
	var capsule := CapsuleMesh.new()
	capsule.radius = 0.43
	capsule.height = 1.8
	body_mesh = MeshInstance3D.new()
	body_mesh.mesh = capsule
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.65, 0.22, 0.18)
	body_mesh.material_override = mat
	body_mesh.position.y = 0.9
	add_child(body_mesh)
	var name_tag := Label3D.new()
	name_tag.text = character_name
	name_tag.position.y = 2.15
	name_tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	name_tag.font_size = 28
	name_tag.pixel_size = 0.006
	add_child(name_tag)
	var collision := CollisionShape3D.new()
	var shape := CapsuleShape3D.new()
	shape.radius = 0.43
	shape.height = 1.8
	collision.shape = shape
	collision.position.y = 0.9
	add_child(collision)

func _physics_process(delta: float) -> void:
	if not is_instance_valid(target):
		return
	attack_timer = maxf(0.0, attack_timer - delta)
	var offset: Vector3 = target.global_position - global_position
	var distance := offset.length()
	if distance > 13.0:
		var direction := offset.normalized()
		velocity.x = direction.x * move_speed
		velocity.z = direction.z * move_speed
		look_at(Vector3(target.global_position.x, global_position.y, target.global_position.z))
	else:
		velocity.x = move_toward(velocity.x, 0.0, 12.0 * delta)
		velocity.z = move_toward(velocity.z, 0.0, 12.0 * delta)
		if attack_timer <= 0.0 and target.has_method("take_damage"):
			target.take_damage(7.0)
			attack_timer = 1.15
	if not is_on_floor():
		velocity.y -= 9.8 * delta
	move_and_slide()

func take_damage(amount: float) -> void:
	health -= amount
	if health <= 0.0:
		defeated.emit()
		queue_free()
