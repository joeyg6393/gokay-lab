in vec2 stScreen;
out vec4 finalColor;
uniform sampler2DShadow shade;
void main(){
    float t = u.size.z;
    vec3 r = ray(stScreen), o = u.eye.xyz;
    float late = ease(23., 29.5, t);
    vec3 moon = normalize(vec3(.146, .37, -1.));
    float glow = saturate(dot(moon, r));
    vec3 halo = vec3(.462, .587, .59) *
                  (pow(glow, 136.) * .284 + .046 * pow(glow, 11.) + .813 * pow(glow, 1347.));
    vec3 c = vec3(.016, .038, .066) * (.92 + .7 * r.y) + halo;
    for (float i = 6.; i >= 0.; i--) {
        float radius = 44. + i * 37.;
        float b = dot(o.xz, r.xz), a = dot(r.xz, r.xz);
        float d =
            (-b + sqrt(max(0., b * b + a * (radius * radius - dot(o.xz, o.xz))))) / max(a, .00001);
        vec3 p = o + d * r;
        float x = atan(p.z, -p.x) * float(12. + i * 3.) / PI + 17.4 * i;
        float h = p.y * .012;
        float id = floor(x), rn = hash(vec2(id, i));
        float trunk =
            abs(fract(x) - .5 - .25 * sin(rn * 67. + h * .71) - .063 * noise(vec2(h * 4., id))) /
            (.022 + .155 * rn * rn);
        vec2 uv = vec2(x, h * 5.);
        float f = fb(uv * 1.52 + vec2(1., .016 * t) + 7.1 * i);
        float leaves = fb(vec2(uv.x, uv.y * 1.22) * 6.7 + f + .007 * t);
        float foliage = ease(.507, .695, f * .78 + .34 * leaves + .067 * cos(h * 2.91 + id));
        float density = max(1. - ease(.725, 1.23, trunk), foliage);
        vec3 wood = mix(vec3(.002, .006, .021), vec3(.024, .053, .07), .133 * i) +
                      vec3(.035, .084, .073) * (.38 + late * .32) * foliage * pow(leaves, 1.8);
        float fog = saturate(.0027 * d);
        c = mix(c, wood, density * (1. - fog * .98) * ease(0., 7., d) * .963);
    }
    float luminous = 0.;
    vec2 wind = vec2(.041, .023) * t;
    for (float j = 0.; j < 39.; j++) {
        float dist = 1.54 + j * 2.33;
        vec3 p = o + r * dist;
        vec2 q = p.xy + vec2(.146, .37) * p.z;
        float veil = noise(p.zy * .047 + p.x * .086 + wind);
        float holes = .611 * noise(q * .103 + t * .017) + .249 * noise(q * .287 + t * .027) +
                      .14 * noise(q * .51);
        float aperture = ease(.403, .732, holes);
        if (u.size.w >= 4.) {
            vec3 d = moonCoord(p);
            if (max(abs(d.x), abs(d.y)) < .498)
                aperture *= .137 + .863 * texture(shade, vec3(.5 + d.xy * vec2(1.), d.z - .012));
        }
        luminous += aperture * exp(-.022 * dist) * (.143 + veil);
    }
    c += vec3(.006, .011, .0134) * luminous * (.226 + .471 * late) * (.23 + .837 * glow);
    c += halo * (.029 + .078 * late) + vec3(.001, .004, .008);
    float through = pow(glow, 16330.) * ease(.18, .5, fb(58. * r.xy + 1.1));
    c += vec3(1.94, 2.012, 1.953) * through;
    finalColor=vec4(c, 100.);
}
