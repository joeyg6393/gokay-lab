layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 attributeSet;
layout(location=3) in vec4 extra;
struct Node {
    vec3 pos, n;
    vec4 attr, aux;
};
vec3 pendulum(vec2 uv, float tag, float t) {
    vec3 pin = contact(t);
    float neck = ease(3.085, 3.344, t);
    float release = ease(3.333, 3.423, t);
    float a = uv.x * PI, b = uv.y * 2. * PI;
    float y = -cos(a), sn = sin(a);
    vec3 radial = vec3(cos(b), 0., sin(b));
    if (tag > .5) {
        vec3 q = pin + vec3(.005, -.011, .004);
        float dip = .079 * neck * (1. - ease(3.339, 3.398, t));
        float snap = .008 * sin(87. * max(0., t - 3.359)) * exp(-14. * max(0., t - 3.359));
        vec3 p = radial * (.031 + .017 * neck + snap) * sn;
        p.xz *= vec2(1.16, .849) * (1. - .62 * dip / .071 * ease(.2, -1., y));
        p.y = y * (.023 + .012 * neck - snap) + .28 * p.x - dip * ease(.02, -1., y);
        return q + p;
    }
    vec3 c = drop(t);
    float growth = .885 + .115 * ease(-.33, 2.807, t);
    float bounce = .063 * sin((t - 3.407) * 68.) * exp(-9. * max(0., t - 3.401)) * release;
    float radius = growth * .175;
    float bulge = (1. - .022 * strain(t) / .127) * (1. - .015 * cos(9. * t + 3. * y));
    float bridge = ease(.38, 1., y);
    vec3 sphere =
        c + radial * radius * sn * (1. - bounce) + vec3(0., y * radius * (1. + 2. * bounce), 0.);
    float r = radius * sn * bulge * (1. - (.227 + .299 * neck) * bridge);
    r = mix(r, .03 + .003 * sin(b * 2. + 1.2), ease(.70, 1.037, y));
    r *= 1. - .965 * neck * pulse((y - .917) * 15.);
    vec3 hung = c + radial * r;
    hung.y += radius * y * (1.022 + .012 * cos(t * 9.));
    hung.y += pow(saturate(y), 4.31) * (pin.y - c.y - radius * (1.022 + .012 * cos(t * 9.)) + .008);
    hung.xz += (pin.xz - c.xz) * bridge;
    hung.y += .01 * bridge * (.94 * cos(b) + .137 * sin(b));
    return mix(hung, sphere, release);
}
vec3 compliant(vec3 p, float t) {
    float weight = exp(-.214 * sq(p.x) - .15 * sq(p.z + .37));
    return vec3(0., weight * deflection(t), .04 * weight * deflection(t));
}
vec3 world(Node v) {
    float t = u.size.z;
    float id = floor(v.attr.z);
    vec3 p = v.pos;
    float side = v.attr.w;
    // Cull whole intersecting strands in the extreme macro shot.
    if (u.size.w == 1. && (id == FUR || id == BRISTLE) && v.aux.y > .5)
        return u.eye.xyz - u.dir.xyz;
    if (id == FORE || id == HIND)
        p = fold(p, t, side, float(id == HIND));
    else if (id == WATER) {
        if (t > 4.48)
            return u.eye.xyz - u.dir.xyz;
        return pendulum(v.attr.xy, side, t) + u.drift.xyz;
    } else if (id == MOULD) {
        return p + vec3(.192 * sin(.677 * t + p.y * .161 + p.z * .08),
                          .302 * cos(.745 * t + p.x * .139 + p.z * .262) +
                              .094 * sin(t * 1.373 + p.y * .741),
                          .154 * sin(.911 * t + .12 * p.x));
    } else if (id == RACHIS || id == BLADE || id == PEARL) {
        float weight = ease(-1.575, -2.158, p.z) * ease(.414, .142, abs(p.x));
        return p + u.drift.xyz + compliant(p, t) * (1. - weight) +
               vec3(.155, 1., .14) * weight * spring(t) +
               vec3(0., .041 * sin(t * 2.51 + p.z * .8) * smoothstep(.4, 3., abs(p.x)), 0.);
    } else {
        if (id == COMB) {
            vec3 base = vec3(side * .111, .798, -.668);
            float f = saturate(length(p - base) * .744);
            float snap = t + side * .147;
            float twitch = .51 * pulse((snap - 6.23 - .15 * f) * 7.4) -
                           .24 * pulse((snap - 6.56 - .15 * f) * 8.) +
                           .23 * pulse((snap - 7.98 - .14 * f) * 6.7);
            float recoil = max(0., snap - 6.34 - .21 * f);
            float ring =
                .14 * sin(recoil * 24.) * exp(-4.3 * recoil) +
                .069 * sin(14. * (snap - 8.097 - .257 * f)) * pulse((snap - 8.267 - .184 * f) * 3.57);
            float bend = ring * sq(f) + airborne(t) * .078 * sin(beat(t) - 2.83 * f) * f;
            p = base + turn(pitch(p - base, (.147 * sin(3.3 * t + side * .9 - 1.4 * f) + twitch) * f -
                                                .46 * airborne(t) + bend),
                            side * (.141 * sin(t * 2. + side - 1.6 * f) - .44 * twitch -
                                    .24 * airborne(t) + .768 * bend));
            p = head(p, t);
        } else if (side == 1.)
            p = head(p, t);
        else if (side >= 3.) {
            float section = v.aux.x;
            if (id == CHITIN) {
                if (section == 0.)
                    section = .3 * v.attr.x;
                else if (section == .3)
                    section = .3 + .5 * v.attr.x;
                else if (section == .8)
                    section = .8 + .12 * v.attr.x;
            }
            float r = ease(.015, .91, section);
            float lift = ease(20.984 + .011 * side, 21.133 + .014 * side, t);
            vec3 anchor = transformBody(p, t);
            vec3 floorPt =
                p + u.drift.xyz + compliant(p, t) +
                vec3(0., .041 * sin(t * 2.51 + p.z * .8) * smoothstep(.4, 3., abs(p.x)), 0.);
            anchor = mix(anchor, floorPt, (1. - lift) * ease(.24, .78, section));
            float gather = ease(21.12 + .021 * side, 21.71 + .036 * side, t);
            vec3 folded = p;
            float j = floor((side - 3.) / 2.);
            folded.x *= 1. - (.648 + .154 * r) * gather * ease(.01, .29, section);
            folded.y = mix(p.y, .34 - .112 * r + .037 * sin(beat(t) - .42 * side),
                           gather * ease(.01, .29, section));
            folded.z = mix(p.z, -.35 + .342 * j + r * (.616 + .128 * j + .065 * cos(beat(t) - side)),
                           gather * ease(.01, .29, section));
            return anchor + transformBody(folded, t) - transformBody(p, t) -
                   vec3(0., .127 * lift * (1. - gather) * r, 0.);
        } else if (p.z > .37) {
            p.y += smoothstep(.37, 2., p.z) *
                   (.049 * sin(t * 2.31) - .16 * airborne(t) * cos(beat(t) - .78));
        }
    }
    return transformBody(p, t);
}
