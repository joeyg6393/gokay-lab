in Vary surf;
out vec4 finalColor;
uniform sampler2D atlas, interior, beneath;
uniform sampler2DShadow sh, shade, visibility;
float breakLight(vec3 p, sampler2DShadow shade) {
    vec3 q = moonCoord(p);
    if (max(abs(q.x), abs(q.y)) > .489)
        return 1.;
    vec2 uv = .5 + q.xy * vec2(1.);
    float sum = 0.;
    for (float j = 0.; j < 6.; j++) {
        float angle = 2.4 * j;
        sum += texture(shade, vec3(uv + .00157 * sqrt(float(j)) * vec2(sin(angle), cos(angle)),
                                    q.z - .0015));
    }
    return sum / 6.;
}
float penumbra(vec3 p, vec3 N, sampler2DShadow map) {
    vec3 a = lightSpace(p + N * .007);
    if (max(abs(a.x), abs(a.y)) > .499)
        return 1.;
    vec2 uv = .5 + a.xy * vec2(1.);
    float z = a.z - .00053;
    float s = 0.;
    for (float i = 0.; i < 9.; i++) {
        float w = i * 2.4;
        s += texture(map, vec3(uv + .000574 * sqrt(float(i)) * vec2(sin(w), cos(w)),
                                z));
    }
    return s / 9.;
}
vec3 aerial(vec3 dir, float t, vec2 off) {
    vec2 uv = dir.xy / (.39 + abs(dir.z)) + off;
    float clouds = fb(uv * 4. + .017 * t);
    float canopy = smoothstep(.38, .65, fb(uv * 11.7));
    float v = pow(saturate(dir.y * .79 + .51), 2.);
    return mix(vec3(.003, .011, .012), vec3(.58, .85, 1.14) * (.27 + clouds),
               v * (.18 + canopy * 1.48));
}
vec3 gloss(vec3 n, vec3 v, vec3 l, float strength) {
    vec3 r = reflect(-v, n);
    vec3 a = normalize(vec3(.41, .785, -.36));
    vec3 b = normalize(vec3(-.25, .47, .82));
    return vec3(.73, .91, 1.12) *
               (strength * pow(saturate(dot(l, r)), 417.) + 2. * pow(saturate(dot(r, a)), 81.)) +
           vec3(1., .72, .41) * pow(saturate(dot(r, b)), 91.);
}
vec3 moonshine(vec3 p, float t) {
    vec2 uv = p.xz + vec2(.64, .72) * p.y;
    float f = fb(uv * .188 + vec2(t * .099, -t * .045) + 6.5);
    return mix(vec3(.106, .192, .326), vec3(1.25, 1.395, 1.48), ease(.31, .643, f));
}
// The front pair have elongated windows with a dark run up to the costa.
// The larger hind pair carry asymmetric lunules. Shape and pigment vary separately.
vec3 ocellus(vec3 base, vec2 st, float h, float side, float dust, float plate, float mottled,
               out float glass, out float crown) {
    vec2 c = mix(vec2(2.458, -.36), vec2(1.844, 1.496), h);
    c += side * vec2(.013, -.009);
    vec2 x = st - c;
    vec2 d = x;
    d.y += d.x * (.258 - .089 * h + .019 * side);
    d.x += d.y * (.216 - .515 * h);
    d /= mix(vec2(.39, .264), vec2(.373, .391), h) * (1. + .038 * side);
    float a = atan(d.y, d.x);
    vec2 axis = vec2(cos(a), sin(a));
    float fan = noise(axis * 8.5 + side * 21. + h * 7. + .09 * d);
    float ray = noise(axis * 28.6 + side * 3.1 + .34 * d);
    float fuzz = (.143 * (dust - .5) + .145 * (plate - .5) + .081 * (ray - .5) + .117 * (fan - .5));
    float offset =
        .055 * sin(a * 3. - .9 + h * 2.) + .053 * cos(2. * a + 1.6) + .063 * sin(a - .92 * side);
    float l = length(d) + offset + fuzz;
    float lit = saturate(.51 + .46 * sin(a + .31) - .16 * cos(a * 2.));
    vec3 rust = mix(vec3(.161, .034, .037), vec3(.323, .103, .048), mottled);
    vec3 dark = mix(vec3(.012, .005, .013), vec3(.027, .012, .022), ray);
    vec3 pollen = mix(vec3(.645, .241, .039), vec3(1., .683, .174), .57 * fan + .43 * plate);
    vec3 linen = vec3(.977, .863, .604);
    float connector = abs(x.x - .054 + .418 * x.y + .091 * sin(x.y * 3.64) + .012 * side);
    float link = ease(.041, .162, -x.y) * ease(.078, .014, connector + .117 * fuzz) * (1. - h);
    base = mix(base, mix(dark, rust, .29 + plate * .4), link * .869);
    float haze = ease(1.69, .923, l - .21 * lit);
    base = mix(base, mix(vec3(.321, .438, .159), rust, .21 + .33 * lit),
               haze * (.312 + .49 * mottled));
    float spill = ease(1.36, .781, l + .134 * sin(a + .4));
    base = mix(base, rust, spill * (.58 + .29 * plate));
    float margin = .968 + .146 * sin(a - .71) + .168 * h + .104 * fan;
    base = mix(base, pollen, ease(margin + .092, margin - .136, l) * (.767 + .209 * lit));
    base = mix(base, dark, ease(.986, .787, l + .098 * lit) * (.974 + .026 * fan));
    float inside = length(d + vec2(-.078, .031)) + .046 * sin(3. * a + .74) + .57 * fuzz;
    float moon = ease(.658, .556, inside + .046 * sin(a + .74) - .047 * h);
    base =
        mix(base, mix(vec3(.136, .181, .174), pollen, .334 + .57 * lit), moon * (.26 + .652 * lit));
    base = mix(base, linen, moon * ease(.208, .921, lit) * (.69 + .241 * plate));
    vec2 cell = d + (1. - h) * vec2(.105, .083) + h * vec2(.052, .141);
    cell.y += .18 * (1. - h) * sq(cell.x) + .041 * sin(a * 2. + .56);
    cell.x += .041 * sin(a * 3. + .118);
    float contour = length(cell * mix(vec2(.742, 1.41), vec2(1.24, .931), h)) +
                    .022 * sin(a * 5. + .221) + .071 * cos(a + side * .411) + .263 * fuzz;
    float iris = ease(.562, .407, contour);
    base = mix(base, mix(dark, vec3(.058, .086, .089), .54 * ray), iris);
    glass = ease(.366, .294, contour + .014 * (plate - .5));
    crown = ease(.569, .396, contour) * ease(.21, .49, contour);
    return base;
}
void main(){
    bool temporal = u.mood.z>0.;
    vec2 screen = temporal ? (gl_FragCoord.xy-u.mood.xy)*u.mood.zw : gl_FragCoord.xy/u.size.xy;
    vec3 p = surf.P;
    float t = u.size.z;
    vec3 view = normalize(u.eye.xyz - p), N = normalize(surf.N), L = u.sun.xyz;
    float id = floor(surf.attrib.z + .5);
    vec2 uv = surf.attrib.xy;
    float tag = surf.attrib.w;
    vec3 cp = cross(dFdx(p), dFdy(p));
    if (id <= HIND) {
        vec3 geo = normalize(cp + 1e-18);
        N = normalize(N + .048 * geo * sign(dot(N, geo)));
    }
    if (dot(N, view) < 0.)
        N = -N;
    float facing = saturate(dot(N, view)), rim = pow(1. - facing, 2.7);
    float sun = penumbra(p, N, sh);
    vec3 shafts = moonshine(p, t) * u.sun.w;
    float canopy = 1.;
    if (u.size.w >= 4.) {
        canopy = breakLight(p, shade);
        shafts *= mix(1., .587 + .413 * canopy, ease(21., 25., t));
    }
    float nd = dot(N, L);
    vec3 fill =
        vec3(.073, .148, .296) * (.548 + .407 * N.y) + vec3(.044, .086, .069) * (.5 - .5 * N.y);
    vec3 key = sun * shafts * max(0., nd) * vec3(.985, 1.16, 1.27);
    vec3 kick =
        vec3(1., .589, .236) * pow(saturate(dot(N, normalize(vec3(1., .25, .55)))), 6.) * .534;
    vec3 col;
    float depth = dot(p - u.eye.xyz, u.dir.xyz);
    if (id <= HIND) {
        float hind = id - 1.;
        vec2 st = surf.rest.xz;
        vec2 tc = (st + vec2(0., 2.)) / vec2(6., 16.) + vec2(0., .5 * hind);
        vec4 tex = texture(atlas, tc);
        float vein = max(tex.r, tex.a * .68), hem = tex.g, wine = tex.b;
        vec2 x = st + vec2(4.481, 8.2) * tag;
        float blot = fb(x * 2.03 + .23 * noise(st * 8.));
        float brush = noise(x * vec2(6.9, 12.1));
        float pigment = noise(x * vec2(41., 68.));
        // Shingle coordinates run along the fan of veins. Each overlapping plate
        // has its own root direction, edge, specular pitch and pigment.
        float r = length(st + vec2(.67, .27));
        float phi = atan(st.y + .27, st.x + .67);
        vec2 lane = mix(vec2((st.y + .28) * 1.34 / (.82 + .214 * st.x), r),
                          vec2(-(st.x + .26) * 1.47 / (.86 + .31 * st.y), r), hind);
        vec2 sheets = lane * vec2(168., 131.);
        sheets += vec2(.614 * noise(x * 31.4) + .15 * noise(st * 62.),
                         1.18 * noise(x * 17.4) + .54 * pigment);
        sheets += vec2(.62 * sin(lane.y * 23. + lane.x * 6.3) + .19 * brush,
                         .145 * sin(lane.x * 73.) + .414 * vein);
        float baseRow = floor(sheets.y);
        float plateID = pigment, lamella = .45, silver = 0.;
        // A visible scale is the exposed distal part of a longer plate underneath
        // two adjacent rows. Its curved lip occludes both of those older rows.
        for (float j = -2.; j <= 0.; j++) {
            float row = baseRow + float(j);
            float xf = sheets.x + hash(vec2(row, tag + 6.34));
            vec2 key = vec2(floor(xf), row);
            float seed = hash(key + tag * .7);
            float dy = sheets.y - row;
            float dx = fract(xf) - .5;
            dx += .115 * (seed - .5) * (dy - .7);
            float groove = cosa(32.1 * dx + seed * 3.6);
            float y = dy * (.492 + .137 * (hash(key + 11.94) - .51));
            float cut = y + .912 * sq(dx) + .031 * sin(17. * dx + seed * 22.) + .013 * groove;
            float cover = ease(.50, .375, abs(dx)) * ease(1.014, .916, cut) * ease(.0, .541, y);
            float normal = ease(.124, 1.01, cut) * (.701 + .299 * groove);
            plateID = mix(plateID, seed, cover);
            lamella = mix(lamella, normal, cover);
            silver = mix(silver, sq(sq(seed)) * normal, cover);
        }
        float footprint = length(fwidth(st));
        float lod = ease(.017, .0035, footprint);
        float plate = mix(pigment, plateID, lod);
        float dusk = .57 * pigment + .43 * noise(x * 102.);
        vec3 celadon =
            mix(vec3(.082, .257, .138), vec3(.582, .829, .351),
                saturate(.187 + .513 * blot + .222 * brush + .145 * cos(st.y * 1.71 + st.x * .926)));
        celadon = mix(celadon, vec3(.321, .641, .347), .28 + .148 * sin(st.y * 4.11 + phi * .237));
        float fold =
            abs(length((st - vec2(.36, .107)) * mix(vec2(.674, 1.), vec2(.769, .944), hind)) -
                mix(3.021, 2.533, hind) + .079 * brush + .029 * sin(st.x * 11.42 + st.y * 4.74));
        float dappleLine = fold + .052 * (dusk - .49);
        celadon =
            mix(celadon, vec3(.193, .231, .112), (.12 + .38 * blot) * pulse(dappleLine * 19.));
        float grain = .57 * plate + .43 * dusk - .5;
        float ridgeTone = vein + .251 * grain;
        celadon = mix(celadon, vec3(.177, .309, .124), ease(.09, .55, ridgeTone) * .556);
        celadon = mix(celadon, vec3(.772, .813, .402), ease(.61, .94, ridgeTone) * .732);
        float band = wine + .346 * grain + .18 * (brush - .5);
        vec3 sienna =
            mix(vec3(.208, .074, .052), vec3(.082, .029, .061), ease(.39, .865, band));
        celadon = mix(celadon, sienna, ease(.226, .67, band));
        float fringe = ease(.81, .984, hem + .335 * grain);
        vec3 straw = mix(vec3(.451, .232, .101), vec3(.928, .819, .488), .344 + .512 * plate);
        celadon = mix(celadon, straw, .49 * fringe);
        float glass = 0., crown = 0.;
        celadon = ocellus(celadon, st, hind, tag, dusk, plate, brush, glass, crown);
        if (surf.value > .003)
            celadon = mix(celadon, straw, .28 + .697 * surf.value);
        float relief = vein * .0074 + sq(vein) * .0038 + .000864 * lamella * lod + .000748 * pigment +
                       .00121 * brush + .0017 * crown;
        vec3 dx = dFdx(p), dy = dFdy(p), du = cross(dy, N), dv = cross(N, dx);
        float det = dot(dx, du);
        vec3 gradient = (du * dFdx(relief) + dv * dFdy(relief)) * sign(det) / max(1.e-10, abs(det));
        N = normalize(N - clamp(gradient, -.49, .49) * (1. - .789 * glass));
        celadon *= .858 + .281 * blot + .29 * (pigment - .5) +
                   (.271 * (plate - .5) + .285 * (lamella - .415)) * lod;
        float v = dot(N, L);
        float tr = .661 * saturate(-v) * (.641 + .329 * dusk - .419 * vein);
        float through =
            (1. - .36 * hind * ease(2.1, .56, st.y)) *
            (.81 +
             .267 * ease(.279, .697,
                         fb((p.xz + p.y * vec2(1.31, .511)) * .542 + vec2(-.147, .24) * t)));
        float beam = pulse((st.x + .584 * st.y - 1.09 - (t - 9.61) * 1.28) * 1.22);
        float curtain = ease(8., 9.5, t) * ease(14., 11.2, t);
        float energy = mix(1., .492 + .621 * beam, curtain);
        float mottling = fb((p.xz + vec2(1.317, .63) * p.y) * .42 + vec2(-.087, .173) * t);
        float scatter = .627 + .483 * ease(.264, .719, mottling);
        vec3 field = fill + kick * .242 +
                       scatter * energy * shafts *
                           (.052 + (.163 + .837 * sun) * (1.112 * saturate(v) + tr)) * through;
        float gleam = pow(saturate(dot(N, normalize(view + L))), 8.);
        vec3 iridescence =
            mix(vec3(.572, .828, .763), vec3(.99, .856, .482), cosa(5.1 * facing + phi + blot));
        vec3 silk = iridescence * (.022 + .281 * silver * lod) * (.253 + gleam) * (.47 + sun);
        float ao = .453 + .547 * ease(.143, 1.17, st.x);
        col = celadon * field * ao + silk + fringe * vec3(.089, .074, .021) * (.3 + plate);
        float slit = fb(st * 9.28 + tag * .53);
        float lustre = .734 + .639 * slit + .194 * (dusk - .51) + .21 * cosa(31. * length(st));
        vec2 delta = st - mix(vec2(2.458, -.36), vec2(1.844, 1.496), hind);
        float foldline = delta.y + .289 * delta.x + .029 * tag + .21 * sq(delta.x) + .004 * brush;
        float flash = pulse((foldline + .091 * dot(view, N) - .005 * tag) * 42.);
        vec3 membrane = texture(beneath,screen).rgb * .811 + vec3(.052, .114, .117) * (.29 + .762 * sun) * lustre;
        membrane += vec3(.158, .211, .156) * flash * lustre * (.33 + .57 * sun);
        membrane += vec3(.09, .116, .083) * pulse(158. * foldline) * (.41 + pigment);
        vec3 mirror = reflect(-view, N);
        membrane += aerial(mirror, t, vec2(.11, .37)) * (.039 + .18 * rim) +
                    .233 * iridescence * gleam * lustre;
        col = mix(col, membrane, .93 * glass);
    } else if (id == MOULD) {
        vec3 rayMoon = normalize(vec3(.146, .37, -1.));
        float nl = dot(N, rayMoon);
        float oblique = pow(saturate(dot(-view, rayMoon)), 8.);
        float ob = abs(uv.y);
        float flank = uv.x * 6.84 - .938 * ob + .047 * sin(uv.x * 13.71 + tag);
        float ribs = .54 * pulse(uv.y * 19.) + .28 * pow(cosa(flank * 2. * PI), 13.);
        float tissue = fb(vec2(uv.x * 6., uv.y * 2.2) + 9.74 * tag);
        float wetness = pow(saturate(dot(reflect(-view, N), rayMoon)), 29.);
        vec3 leaf =
            mix(vec3(.009, .022, .022), vec3(.053, .133, .061), tissue * .73 + tag * .302);
        leaf += vec3(.049, .065, .041) * ribs;
        if (tag < .001)
            leaf = vec3(.023, .016, .014) * (.61 + tissue);
        vec3 direct = leaf * (.061 + .128 * abs(nl) + .512 * oblique * saturate(-nl)) +
                        vec3(.148, .237, .25) * wetness * (.321 + .799 * tissue);
        col = direct * (.126 + .874 * canopy);
        col += vec3(.003, .007, .01) * (.57 + tissue) +
               vec3(.018, .037, .043) * rim * oblique * tag * canopy;
    } else if (id == BLADE || id == RACHIS) {
        float v = abs(uv.y);
        float b = uv.x * (tag == .668 ? 7. : 16.) - .63 * v - .136 * sin(v * 4. + uv.x * 22.);
        float veins = pow(.5 + .5 * cos(b * 2. * PI), 14.);
        float f = fb(surf.rest.xz * 8.3 + tag * 4.);
        float middle = id == BLADE ? pulse(uv.y * 21.) : .57;
        vec2 st = surf.rest.xz;
        vec3 base = mix(vec3(.008, .038, .034), vec3(.108, .278, .079),
                          saturate(tag * .37 + .85 * f + veins * .173 - .238));
        base = mix(base, vec3(.296, .417, .127), .45 * middle + .126 * veins);
        vec3 bump =
            normalize(N + vec3(noise(st * 98.) - .5, .06, noise(st * 98. + 3.6) - .5) * .19 +
                      vec3(0., 0., .083 * sin(2. * PI * b)));
        float spec = pow(saturate(dot(bump, normalize(view + L))), 87.);
        float occl = 1. - .61 * pulse(length((p - u.origin.xyz) * vec3(1.5, .52, .85)));
        col = base * (fill * .692 + key * .95 + shafts * sun * .447 * saturate(-nd) + kick * .42) *
              occl;
        col += shafts * (spec * .49 * sun +
                         (.062 * rim + .031) * aerial(reflect(-view, bump), t, vec2(1.2)));
        if (id == BLADE) {
            float ribbon = ease(.86, 1., v);
            col += ribbon * sun * vec3(.055, .083, .024);
            if (abs(tag - .668) < .0001) {
                float span = uv.x;
                float rib = span * 9.17 - .566 * v - .117 * sin(span * 27. + uv.y * .772) -
                            .055 * v * sin(uv.y * 6. + span * 11.);
                float branch = pow(
                    cosa(2. * PI * (rib + .349 * ease(.39, .97, v) * sin(span * 26. + 1.1))), 42.);
                float mid = pulse(v * 34.) * (1. - ease(.935, .999, span));
                float cells = fb(vec2(uv.x * 75., uv.y * 25.) + rib);
                float thin = (.18 + .82 * ease(.79, 1., span));
                float shine = pow(saturate(dot(reflect(-view, bump), L)), 136.);
                col += vec3(.212, .296, .061) * (.376 * mid + .344 * branch + .411 * veins) *
                       (.27 + thin + cells);
                col += thin * vec3(.077, .19, .062) * (.04 + .26 * cells + .162 * v);
                col += (.15 + thin) * vec3(.316, .519, .533) * (.627 * shine + .138 * rim) * cells;
                col *= .755 + .56 * cells;
                col += base * (.17 + .54 * f + .32 * rim) * vec3(.544, .495, .751);
                col += ribbon * vec3(.057, .092, .023) * (.29 + f);
                col += vec3(.036, .052, .036) *
                       pow(saturate(dot(N, normalize(vec3(-.804, .48, -.44)))), 5.);
            }
        }
        if (u.size.w == 0. && id == BLADE) {
            float sheen = pow(saturate(dot(N, normalize(vec3(-.525, .473, .64)))), 2.);
            col += vec3(.034, .107, .067) * (.225 + sheen) * (.226 + .52 * f + .481 * middle) *
                   (.052 + .71 * ease(.77, .985, v));
        }
        col *= 1. - .877 * surf.value * ease(21.224, 21.018, t);
        col *= (.44 + .56 * exp(-.084 * abs(p.y))) *
               (1. - .362 * ease(8.8, 12.3, t) * ease(23.8, 19.4, t));
    } else if (id == WATER || id == PEARL || id == EYE) {
        vec3 r = reflect(-view, N);
        vec3 refl = aerial(r, t, vec2(.41));
        vec3 spec = gloss(N, view, L, 6.) +
                      .73 * pow(saturate(dot(r, normalize(vec3(-.73, .181, -.64)))), 192.);
        if (id == EYE) {
            vec2 x = uv * vec2(89., 169.) + .039 * noise(uv * 148.);
            x.x += .5 * mod(floor(x.y), 2.);
            vec2 unit = (fract(x) - .5);
            float facets = ease(.549, .314, length(unit));
            vec2 lenslet =
                .024 * unit + .015 * (vec2(hash(floor(x) + .33), hash(floor(x) + 1.13)) - .5);
            r = normalize(r + vec3(lenslet.x, lenslet.y, -.4 * lenslet.x));
            float f = hash(floor(x));
            float ao = .31 + .69 * ease(-.28, .49, r.y);
            float horizon = fb(r.xy * 4.4 + r.z * 2.8 + .01 * t);
            float canopy = noise(r.xz * 16. + r.y * 13.54 + .014 * t);
            float veil = ease(.39, .71, horizon + .21 * canopy);
            vec3 reflected =
                vec3(.458, .689, .756) * (.065 + 1.29 * veil) * pow(saturate(.63 + r.y * .45), 3.);
            float skyGlint = pow(saturate(dot(r, normalize(vec3(-.204, .774, -.592)))), 77.) * veil;
            vec3 skyFill = vec3(.476, .875, .991) * skyGlint * (.37 + 1.34 * f);
            float fleck = pow(saturate(dot(r, normalize(vec3(-.29, .737, -.589)))), 831.);
            float lens = ease(.1, .78, r.y + .16 * horizon);
            col = vec3(.022, .008, .005) * (.35 + facets * (1.25 * f + .63) + noise(x * .186)) *
                      (.29 + sun) * ao +
                  (.108 + .114 * rim) * reflected * ao * (.57 + .78 * facets * f) + skyFill +
                  vec3(.914, .987, .998) * fleck * (1.86 + .71 * facets) +
                  vec3(.121, .062, .031) * rim * (.19 + sun * .34);
            col += vec3(.019, .009, .005) * facets * sq(f) * (.6 + lens) + .012 * refl * facets;
            col += vec3(.308, .486, .56) * (.1 + .64 * f) *
                   pow(saturate(dot(r, normalize(vec3(.319, .866, .34)))), 36.) * facets * canopy;
            float rimShadow = ease(.04, .61, facing);
            col *= .334 + .666 * rimShadow;
            col += vec3(.015, .012, .006) * sq(saturate(.41 - r.y)) * (.18 + .74 * facets) *
                   (.36 + .49 * noise(x * .083));
            col += vec3(.142, .08, .027) *
                   pow(saturate(dot(r, normalize(vec3(-.66, .17, .54)))), 43.) *
                   (.06 + .71 * facets) * veil;
        } else {
            // Snell at the front surface and again where the inner chord exits.
            vec3 rayIn = refract(-view, N, 1. / 1.333);
            vec3 exitNormal = normalize(N - 2. * dot(rayIn, N) * rayIn);
            vec3 outDir = refract(rayIn, -exitNormal, 1.333);
            float fr = .0204 + .9796 * pow(1. - facing, 4.31);
            if (id == WATER) {
                vec3 rel =
                    (p - drop(t) - u.drift.xyz) / (.175 * (.885 + .115 * ease(-.33, 2.807, t)));
                float bridge = ease(.391, 1.117, rel.y) * (1. - ease(3.348, 3.46, t));
                float B = dot(rel, rayIn);
                float D = B * B - dot(rel, rel) + 1.;
                vec3 nExit = normalize(rel + rayIn * (-B + sqrt(max(.0, D))));
                vec3 corr = refract(rayIn, -nExit, 1.333);
                float throughBulb = bridge * ease(.425, .714, D) * ease(.13, .412, length(corr));
                outDir = normalize(mix(outDir, corr, throughBulb));
                float z = max(.0001, dot(outDir, u.dir.xyz));
                vec2 proj =
                    vec2(.5625 * dot(outDir, u.right.xyz), dot(outDir, u.up.xyz)) / (2.9 * z);
                vec3 bg = texture(interior, clamp(.5 + proj, 0., 1.)).xyz;
                vec3 remote = aerial(outDir, t, vec2(.1, .2)) * vec3(.214, .264, .192);
                vec3 tr = mix(remote, bg * 1.98, ease(.499, .404, max(abs(proj.x), abs(proj.y))));
                // The deep canopy peeks through a ragged break above the fern.
                vec2 dir = vec2(dot(outDir, u.right.xyz), outDir.y);
                vec2 q = dir * vec2(6., 9.) + vec2(1., .7);
                float trees = fb(q + vec2(1., t * .029));
                float leaves = fb(q * 4.73 + trees);
                float canopyGap = ease(.433, .599, .69 * trees + .31 * leaves);
                float rayHeight = dir.y + .167 * dir.x;
                float slot =
                    exp(-sq((rayHeight - .27 - .163 * trees) / .177) - sq((dir.x - .056) / .685));
                float occlude = 1. - ease(.51, .78, tr.g * 3.);
                tr += vec3(.265, .382, .414) * slot * canopyGap * occlude;
                vec3 trapped = vec3(.016, .053, .029) * (.472 + 1.16 * noise(r.xz * 4.73));
                tr = mix(tr, trapped, ease(.367, .933, bridge));
                float edge = ease(.195, .018, facing);
                vec3 env = aerial(r, t, vec2(.01, .07)) * vec3(.68, .773, .658);
                float opening = fb(r.xz * 10. + vec2(.21, .315) * r.y + t * .014);
                vec3 shine = vec3(.87, .987, 1.06) * (.22 + 1.85 * ease(.32, .69, opening)) *
                               pow(saturate(dot(r, normalize(vec3(-.52, .879, .19)))), 218.);
                shine += vec3(.136, .181, .174) *
                         pow(saturate(dot(r, normalize(vec3(.184, .836, .34)))), 62.) *
                         ease(.36, .76, opening) * .7;
                // Reflection of canopy gaps in the first surface and the internally reflected chord.
                vec3 bounce = reflect(rayIn, exitNormal);
                vec3 n3 = exitNormal - 2. * dot(bounce, exitNormal) * bounce;
                vec3 internal = refract(bounce, -n3, 1.333);
                vec3 lit = aerial(internal, t, vec2(.06, .74)) * vec3(.51, .621, .49);
                float rip = fb(r.xy * 6. + r.z * .24 + .023 * t);
                vec3 wet = mix(tr * vec3(.95, .977, .959), env, fr) + (.027 + .084 * rim) * lit;
                wet += .13 * env * ease(.24, .77, rip);
                wet = mix(wet, env * .163 + trapped, bridge * .648);
                float glancing = pow(saturate(dot(r, normalize(vec3(-.912, .124, .388)))), 73.);
                wet += glancing * vec3(.514, .652, .736) * (.134 + 1.36 * ease(.36, .684, rip));
                wet += vec3(.473, .679, .706) *
                       pow(saturate(dot(r, normalize(vec3(-.973, .375, -.264)))), 64.) *
                       (.11 + .51 * rip) * ease(.29, .68, opening);
                wet += vec3(.713, .824, .568) *
                       pow(saturate(dot(internal, normalize(vec3(-.32, .768, .49)))), 27.) * 1.07;
                wet += vec3(.229, .247, .146) * ease(.49, .757, rip) * sq(saturate(-r.y)) *
                       ease(.354, .67, r.x);
                float root = ease(.342, .799, rel.y) * (1. - ease(3.31, 3.42, t));
                float angular =
                    fb(vec2(5. * r.x - 1.4 * rel.y, 6.7 * r.y + 3.551 * rel.y) + .04 * t);
                vec3 green = vec3(.013, .054, .031) * (.566 + .64 * angular);
                wet = mix(wet, green + vec3(.024, .049, .043) * ease(.346, .737, angular),
                          .877 * root);
                float h = pow(saturate(dot(r, normalize(vec3(-.865, .412, .421)))), 149.);
                shine += vec3(1.17, 1.361, 1.423) * h * (.213 + 1.83 * ease(.342, .553, angular));
                col = wet + shine * (.62 + .68 * sun) + vec3(.002, .007, .005) +
                      edge * vec3(.036, .059, .061);
                col += vec3(1., .83, .533) *
                       pow(saturate(dot(r, normalize(vec3(-.88, .472, -.025)))), 572.) *
                       (.247 + 1.14 * pulse((t - 2.25) * 3.));
                col = mix(col, col * vec3(.36, .66, .296) + vec3(.016, .041, .017),
                          ease(.845, 1., uv.x) * (1. - ease(3.334, 3.43, t)));
            } else {
                col = mix(vec3(.017, .059, .03) * (.47 + sun * sq(1. - nd)), refl, fr) +
                      spec * (.327 + .63 * sun);
            }
        }
    } else {
        vec3 ivory = vec3(.657, .599, .458), crimson = vec3(.138, .052, .044);
        bool tuft = id == FUR || id == BRISTLE;
        vec3 base = id == IVORY || id == FUR ? ivory
                      : id == COMB             ? vec3(.539, .298, .091)
                      : id == CHITIN           ? vec3(.197, .076, .043)
                                               : crimson;
        if (tuft)
            base *= mix(.248, 1.521, .48 * uv.x + .52 * surf.value);
        vec3 glow = shafts * (.033 + .13 * sun) * (.26 + .74 * max(-nd, 0.));
        vec3 edgeGlow =
            vec3(.37, .652, .99) * sq(saturate(dot(N, normalize(vec3(-.62, .41, .66))))) * rim;
        vec3 fibreLight = vec3(.64, .784, .895) *
                            pow(saturate(dot(N, normalize(vec3(-.942, .325, -.2)))), 3.) * sun;
        if (id == CHITIN) {
            fill += vec3(.119, .141, .216);
            float seam = ease(.7, .91, uv.x) * ease(1., .954, uv.x);
            base *= .71 + .33 * noise(surf.rest.xy * 118.);
            base = mix(base, vec3(.638, .331, .132), .44 * seam);
        }
        col = base * (fill + key * 1.43 + kick + glow + fibreLight * .92 + edgeGlow) *
              (.43 + .57 * ease(.257, .91, surf.rest.y));
        if (tuft)
            col += base * pow(uv.x, 3.) * (.12 + .96 * sun) * (.2 + .86 * rim);
        col += base * rim * (.074 + .288 * sun);
        if (id == COMB || id == CHITIN) {
            float grain = noise(uv * vec2(80., 33.) + .053 * sin(uv.x * 144.));
            col += gloss(N, view, L, 1.7) * (id == COMB ? .119 : .022) * sun * (.36 + grain);
            if (id == CHITIN)
                col *= .58 + .423 * grain;
        }
        if (id == COMB)
            col += base * .168 * (.24 + sin(uv.x * 414.) * .147 + facing);
        if (id == FUR || id == IVORY || id == BRISTLE || id == BROW) {
            vec3 h = surf.rest;
            float mottling = fb(h.zy * 19. + h.x * 8.24);
            float layer = saturate((mottling - .215) * 1.25);
            float brow = ease(.64, .87, h.y);
            float occlusion = 1. - .57 * pulse((h.z + .361) * 11.) * ease(.99, .541, h.y);
            float silk = ease(.238, .387, abs(h.x));
            vec3 bounce = vec3(.76, .793, .688) * (.084 + .073 * brow) * (.45 + layer);
            vec3 amber = vec3(.216, .108, .035) * (.18 + layer) * ease(.22, .82, abs(h.y - .25));
            if (tag == 1.) {
                float d =
                    length((h - vec3(sign(h.x) * .19, .611, -.672)) / vec3(.123, .131, .116));
                occlusion *= mix(.46, 1., ease(.912, 1.49, d));
                float tuftShade = ease(.572, .834, h.y);
                occlusion *= .62 + .424 * tuftShade;
                amber *= .203 + .791 * silk;
            }
            col = col * vec3(.98, 1., .925) * (.41 + .83 * layer);
            col += base * (bounce + amber) * (.48 + silk) * (.56 + .64 * uv.x);
            if (tuft) {
                col += base * vec3(.397, .483, .552) * sq(uv.x) * (.27 + rim) *
                       (.32 + .952 * surf.value);
                col += vec3(.028, .046, .057) * uv.x * sq(surf.value);
            }
            vec3 extra =
                vec3(.72, .876, .98) * pow(saturate(dot(N, normalize(vec3(-.23, .9, -.52)))), 6.);
            col += extra * base * layer * .523 * (.427 + 2.3 * rim) * (.28 + 1.43 * uv.x);
            col *= occlusion;
        }
        if (id == COMB) {
            float along = (surf.value < .001 ? uv.x : surf.value);
            float amber = .61 + .49 * noise(vec2(41. * along, tag + 3.));
            col *= amber * (.754 + .193 * noise(uv * 11.) + .167 * cos(along * 354.));
            col += vec3(.157, .082, .029) * (.09 + .46 * facing) * (1. - sun);
        }
    }
    float counter = ease(24.2, 28., t);
    if (id == FUR || id == IVORY || id == CHITIN || id == BRISTLE || id == BROW)
        col *= 1. - counter * .749;
    if (id <= HIND) {
        vec3 source = normalize(vec3(.146, .37, -1.));
        float backlight = pow(saturate(dot(-view, source)), 5.) * canopy;
        col *= 1. - .186 * counter;
        col +=
            vec3(.143, .221, .086) * counter * backlight * abs(dot(N, source)) * (.29 + .71 * sun);
    }
    float fog = 1. - exp(-(id == MOULD ? .00378 : .00161) * max(depth - 9., 0.));
    col = mix(col, vec3(.046, .099, .171) * u.sun.w, fog);
    // Store log defocus per sample. Averaging raw depth here
    // creates false in-focus contours at a foreground occlusion.
    float radius = abs(1. / depth - 1. / u.eye.w) * u.drift.w * .5 / u.dir.w;
    if(id==FUR || id==BRISTLE) {
        // Sub-pixel fibres spread over the sensor in the wider shots.
        float softness = ease(1.5,5.,u.lens.x);
        radius = max(radius, (2.6+4.5*softness)/u.size.y);
        col = mix(col, col/(1.+1.58*col), softness*.82);
    }
    finalColor = vec4(min(col, vec3(8.)), log2(1. + min(.041, radius) * u.size.y));
    if(temporal){
        float visible = texture(visibility,vec3(screen,gl_FragCoord.z));
        finalColor = vec4(finalColor.rgb,1.)*visible;
    }
}
