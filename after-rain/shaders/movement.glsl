vec3 turn(vec3 p, float a) {
    float c = cos(a), s = sin(a);
    return vec3(c * p.x - s * p.z, p.y, c * p.z + s * p.x);
}
vec3 roll(vec3 p, float a) {
    float c = cos(a), s = sin(a);
    return vec3(c * p.x - s * p.y, c * p.y + s * p.x, p.z);
}
vec3 pitch(vec3 p, float a) {
    float c = cos(a), s = sin(a);
    return vec3(p.x, c * p.y - s * p.z, c * p.z + s * p.y);
}
float airborne(float t) { return ease(20.83, 21.43, t); }
float beat(float t) {
    float x = t - 21.04 - .196 * ease(28.58, 30.12, t);
    return 6.2831853 * (1.27 * x + .053 * x * x + .047 * sin(2.4 * x)) + .81;
}
float spread(float t) { return .094 * ease(8.1, 10.6, t) + .906 * ease(13.46, 18.59, t); }
vec3 breeze(float t) {
    float a = t - 21.1;
    return vec3(.12 * sin(t * .91) + .07 * sin(1.41 * t),
             .064 * sin(1.85 * t) + .028 * sin(2.92 * t) +
                 .13 * ease(0., .28, a) * (1. + .46 * sin(13. * a) * exp(-1.7 * a)),
             .035 * cos(1.08 * t));
}
// Deflection under the six feet, then release of elastic strain.
float deflection(float t) {
    float kick = pulse((t - 20.942) * 9.5);
    float u = max(0., t - 21.054);
    float weight = (1. - ease(21.018, 21.248, t)) *
                   (.052 + .051 * kick + .011 * pulse((t - 20.556) * 5.8));
    return -weight + .04 * sin(u * 27.3) * exp(-5.32 * u);
}
float headturn(float t) {
    return -.07 - .18 * ease(5.7, 6.85, t) + .16 * ease(8.15, 10.4, t) + .04 * sin(t * 1.85);
}
float look(float t) {
    return .05 * sin(t * 2.31) + .19 * ease(3.6, 5.55, t) - .09 * ease(7., 9.5, t) +
           .09 * ease(18.1, 20.84, t);
}
vec3 head(vec3 p, float t) {
    vec3 h = vec3(0., .625, -.405);
    return h + pitch(turn(p - h, -headturn(t)), look(t));
}
// The same flexural mode drives the tip, the wet contact line and the meniscus.
float strain(float t) { return .035 * ease(.85, 3.21, t) + .092 * ease(3.035, 3.348, t); }
float spring(float t) {
    float dt = max(0., t - 3.296);
    return -.023 * ease(.83, 3.15, t) +
           .111 * (1. - exp(-dt * 5.65) * (cos(dt * 32.) + .17656 * sin(dt * 32.)));
}
vec3 contact(float t) {
    float w = spring(t);
    return vec3(.006 + .155 * w, .201 + w, -2.149 + .14 * w);
}
vec3 drop(float t) {
    float dt = max(t - 3.323, 0.);
    return contact(min(3.323, t)) + vec3(.004 * sin(5. * t) - .19 * dt,
                                       -.183 - strain(t) - .424 * dt - 14.32 * dt * dt,
                                       -.022 + .006 * sin(t * 3.16) - .128 * dt);
}
vec3 angles(float t) {
    float a = max(0., t - 21.08), f = airborne(t), b = beat(t);
    return vec3(
        -.124 * pulse((t - 21.082) * 7.48) + .008 * sin(t * 1.84) +
            .083 * ease(18.7, 20.25, t) - .078 * pulse((t - 20.62) * 5.) +
            f * (.335 + .062 * sin(b + .3) + .03 * sin(2.4 * a + .82) + .13 * cos(a * 1.04)),
        f * (.141 + .07 * sin(3.14 * a + .81) + .29 * sin(a * 1.42) - .22 * sin(a * .75) -
             .32 * ease(4., 7., a)),
        .013 * sin(1.16 * t) + f * (.238 * cos(a * 1.48) + .073 * sin(a * 2.67 + .51) +
                                      .14 * sin(.89 * a) + .07 * sin(b - .4)));
}
vec3 insect(float t) {
    float a = max(t - 21.03, 0.), f = airborne(t), b = beat(t);
    float v = a * a / (.38 + a);
    vec3 path =
        vec3(2.9 * (1. - cos(a * 1.42)) - 3.8 * (1. - cos(a * .75)) + 1.25 * v -
              3. * max(a - 5.6, 0.) * ease(5.6, 9.6, a),
          v * (5.4 + .85 * sin(a * .9)) + (.19 + .052 * sin(1.7 * a)) * f * sin(b - 2.24) +
              .033 * f * sin(2. * b - .657) + .676 * ease(0., .458, a) +
              .432 * ease(20.908, 21.235, t) + .5 * sin(a) * f,
          -v * (5.7 + .66 * a));
    return breeze(min(21.03, t)) +
           vec3(0.,
             .613 + deflection(t) * .756 + .018 * sin(t * 2.3) + .068 * ease(4., 8., t) -
                 .098 * pulse((t - 20.65) * 5.),
             -.069 * ease(5.6, 9., t)) +
           path;
}
vec3 transformBody(vec3 p, float t) {
    vec3 a = angles(t);
    return insect(t) + turn(roll(pitch(p - vec3(0., .613, 0.), a.x), a.z), a.y);
}
vec3 fold(vec3 p, float t, float side, float hind) {
    float s = spread(t - .284 * side), x = p.x, z = p.z;
    float r = clamp((x - .16) * .19, 0., 1.1);
    float tail = max(z - 2.06, 0.);
    float f = ease(20.73, 21.159, t), b = beat(t);
    float curl = (1. - ease(10.15, 16.12, t + side * .22)) * (1. - f);
    // Bend along the length of the tail and add torsion around its midline.
    float twisted =
        (.52 * sin(z * 3. + t * .8 + side * .38) + .27 + curl * .55) * ease(2.55, 4.74, z);
    float cable = ease(2.31, 5.47, z);
    float stream = beat(t - .047 * tail - .032 * side) - .28 * hind;
    twisted += cable * f * (.419 * sin(stream - .431 * tail) + .171 * side * cos(stream * .461));
    float d = x - (1.466 + .294 * cos(z * 1.853));
    x += d * (cos(twisted) - 1.) + tail * (.082 * sin(t * 1.7 - z + side * .79) - curl * .094);
    float y =
        p.y + sin(twisted) * d + tail * (.135 * sin(z * 1.87 - t * 1.76 + side * .42) + .05);
    y += curl * tail * tail * .099;
    y += f * cable * (.224 * sin(stream - 1.845) - .203 * sin(b - .821));
    x +=
        f * cable * (.138 * sin(stream - .069 * tail) + .084 * side * cos(.46 * stream - 1.131));
    z -= f * cable * (.119 + .103 * cos(stream - .5));
    z -= curl * .063 * tail * tail;
    float sweep =
        mix(.585, .011, hind) * (1. - s) + .055 * sin(t * 1.83 + .5 * side) +
        f * (.124 + .173 * cos(b - r * .91 - .061 * hind) + .044 * side * sin(.34 * b - .322));
    // A flexible tail streams aft while the load-bearing part sweeps forward.
    // Reducing its lateral sweep keeps the two filaments on opposite sides.
    sweep *= 1. - f * cable * .691;
    float pivot = .19, za = mix(mix(-.255, .12, hind), -.04, f);
    vec3 arm = turn(vec3(x - pivot, y, z - za), sweep);
    float lag = (.552 * r * r + .154 * z + .139 * hind + .143 * tail) *
                (1. + .094 * cos(.24 * b + side * .732));
    float rest = mix(.868, .41, hind) * (1. - s) + .146 + .05 * sin(1.38 * t + .44 * side - r) +
                 .045 * sin(3.34 * t + .72 * side - z);
    rest += .19 * pulse((t - 18.43 - .16 * side) * 2.1) - .105 * ease(19.5, 20.6, t);
    float flex = .127 * pulse((t - 16.44 - .32 * side) * 2.91) -
                 .036 * pulse((t - 17.12 - .21 * side) * 3.1);
    rest += flex * (1. - hind * .33) * r + .044 * side * ease(15., 18.3, t);
    float pressure = 1. - .166 * pulse((t - 25.748) * 3.3) - .205 * pulse((t - 28.262) * 4.);
    float stroke = .216 +
                   pressure * (1.004 + .083 * cos(.34 * b + side * 1.37)) *
                       sin(b - lag + .091 * side + .063 * sin(.35 * b + side * 1.6)) +
                   .077 * sin(2. * b - 2. * lag);
    float restLimit = .095 - .994 * ease(21.298, 21.84, t);
    float raw = mix(rest, stroke, f);
    float angle = .5 * (raw + restLimit + sqrt(sq(raw - restLimit) + .0081));
    float bend = .055 * sin(z * 1.7 - t * 2.3) * r - .069 * r * r;
    arm.y += arm.x * bend - f * .124 * hind +
             ease(21.25, 21.91, t) *
                 (.101 * sin(b - z * .8) * z - .087 * z - .16 * tail * cos(.74 * b - z * 1.28));
    arm.y +=
        f * r * ((z - .061) * .131 * cos(b - lag - .381) + .115 * sin(b - 2. * lag - .72)) +
        .055 * r * flex;
    vec3 q = roll(arm, angle);
    float soft = .5 * (q.x + .144 + sqrt(sq(q.x - .144) + .116));
    q.x = mix(q.x, soft, hind * f * ease(1.15, 2.6, z));
    q.y += ease(1.1, 4.64, z) * .261 * pulse((t - 21.095) * 7.3);
    return vec3(side * (q.x + pivot), .827 - hind * .112 * (1. - f) + q.y, q.z + za);
}
