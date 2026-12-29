const N = 16;
struct Const { a: f32, @align(N) b: f32 }
struct Small { @size(4) a: vec3f, b: f32 }
struct Twelve { a: f32, @align(12) b: f32 }
struct Zero { a: f32, @align(0) b: f32 }
