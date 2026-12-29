struct L { p: f32, r: f32 }
/* old layout /* v1 */ struct L { p: vec3f, r: vec3f } */
/* a // does not end this block, and //* opens a second one */ struct L { p: vec4f } */
struct/* a comment separates tokens */M { p: f32, // */ /* and this opens nothing
  r: vec3f }
