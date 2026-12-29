struct Lit { a: f32, @align(16u) b: f32, @size(32i) c: f32, @align(0x20) d: f32, e: f32 }
struct Com {
  a: f32, // a block opener in a line comment /* must not hide the next member
  b: vec3f,
  c: f32, /* tail */
}
