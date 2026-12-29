const N = 16;
struct Const { a: f32, @align(N) b: f32 }
struct Small { @size(4) a: vec3f, b: f32 }
