#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler2DShadow;

layout(std140) uniform Frame {
    vec4 size, eye, right, up, dir, sun, origin, drift, lens, mood;
} u;
float saturate(float x) {return clamp(x,0.,1.);}
vec3 saturate(vec3 x) {return clamp(x,0.,1.);}
const float FORE=1.;
const float HIND=2.;
const float FUR=3.;
const float IVORY=4.;
const float EYE=5.;
const float CHITIN=6.;
const float COMB=7.;
const float RACHIS=8.;
const float BLADE=9.;
const float PEARL=10.;
const float WATER=11.;
const float BROW=12.;
const float BRISTLE=13.;
const float VELVET=14.;
const float MOULD=15.;
const float PI = 3.14159265;
float hash(vec2 p) {
    vec3 x = fract(p.xyx * vec3(.1031, .103, .0973));
    x += dot(x, x.yzx + 33.33);
    return fract((x.x + x.y) * x.z);
}
float noise(vec2 x) {
    vec2 p = floor(x), f = fract(x);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(p), hash(p + vec2(1., 0.)), f.x),
               mix(hash(p + vec2(0., 1.)), hash(p + 1.), f.x), f.y);
}
float fb(vec2 p) {
    return .55 * noise(p) + .26 * noise(2.13 * p + 15.1) + .135 * noise(4.75 * p) +
           .055 * noise(10.5 * p);
}
float cosa(float x) { return .5 + .5 * cos(x); }
vec3 ray(vec2 uv) {
    return normalize(u.dir.xyz + (uv.y - .5) * u.up.xyz * u.dir.w +
                     (uv.x - .5) * (16. / 9.) * u.dir.w * u.right.xyz);
}
vec4 projectPos(vec3 p) {
    vec3 v = p - u.eye.xyz;
    float z = dot(v, u.dir.xyz);
    vec2 xy = vec2(dot(v, u.right.xyz) * .5625, dot(v, u.up.xyz)) * 2. / u.dir.w;
    float blur = clamp(u.drift.w * (1. - z / u.eye.w) / u.dir.w, -.015 * z, .015 * z);
    xy += u.lens.zw * vec2(.5625, 1.) * blur;
    return vec4(xy + 2. * vec2(u.right.w, u.up.w) * z / u.size.xy, z - .1, z);
}
vec3 lightSpace(vec3 p) {
    vec3 l = u.sun.xyz, r = normalize(cross(l, vec3(0., 1., 0.))), up = cross(r, l);
    p -= u.origin.xyz;
    return vec3(dot(p, r) / 14., dot(p, up) / 14., .5 - dot(p, l) / 26.);
}
vec3 moonCoord(vec3 p) {
    vec2 uv = (p.xy + vec2(.146, .37) * (140. + p.z) - vec2(13., 62.)) / 126.;
    return vec3(uv, .77 + p.z * .0038);
}
float ease(float a, float b, float t) {
    float x = clamp((t - a) / (b - a), 0., 1.);
    return x * x * (3. - 2. * x);
}
float sq(float x) { return x * x; }
float pulse(float x) { return exp(-x * x); }
