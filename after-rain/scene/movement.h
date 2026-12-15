struct Frame {
    Q size, eye, right, up, dir, sun, origin, drift, lens, mood;
};
CLASS float ease(float a, float b, float t) {
    float x = clamp((t - a) / (b - a), 0.f, 1.f);
    return x * x * (3 - 2 * x);
}
CLASS float sq(float x) { return x * x; }
CLASS float pulse(float x) { return exp(-x * x); }
CLASS V turn(V p, float a) {
    float c = cos(a), s = sin(a);
    return V{c * p.x - s * p.z, p.y, c * p.z + s * p.x};
}
CLASS V roll(V p, float a) {
    float c = cos(a), s = sin(a);
    return V{c * p.x - s * p.y, c * p.y + s * p.x, p.z};
}
CLASS V pitch(V p, float a) {
    float c = cos(a), s = sin(a);
    return V{p.x, c * p.y - s * p.z, c * p.z + s * p.y};
}
CLASS float airborne(float t) { return ease(20.83f, 21.43f, t); }
CLASS float beat(float t) {
    float x = t - 21.04f - .196f * ease(28.58f, 30.12f, t);
    return 6.2831853f * (1.27f * x + .053f * x * x + .047f * sin(2.4f * x)) + .81f;
}
CLASS float spread(float t) { return .094f * ease(8.1f, 10.6f, t) + .906f * ease(13.46f, 18.59f, t); }
CLASS V breeze(float t) {
    float a = t - 21.1f;
    return V{.12f * sin(t * .91f) + .07f * sin(1.41f * t),
             .064f * sin(1.85f * t) + .028f * sin(2.92f * t) +
                 .13f * ease(0.f, .28f, a) * (1 + .46f * sin(13 * a) * exp(-1.7f * a)),
             .035f * cos(1.08f * t)};
}
// Deflection under the six feet, then release of elastic strain.
CLASS float deflection(float t) {
    float kick = pulse((t - 20.942f) * 9.5f);
    float u = max(0.f, t - 21.054f);
    float weight = (1.f - ease(21.018f, 21.248f, t)) *
                   (.052f + .051f * kick + .011f * pulse((t - 20.556f) * 5.8f));
    return -weight + .04f * sin(u * 27.3f) * exp(-5.32f * u);
}
CLASS float headturn(float t) {
    return -.07f - .18f * ease(5.7f, 6.85f, t) + .16f * ease(8.15f, 10.4f, t) + .04f * sin(t * 1.85f);
}
CLASS float look(float t) {
    return .05f * sin(t * 2.31f) + .19f * ease(3.6f, 5.55f, t) - .09f * ease(7.f, 9.5f, t) +
           .09f * ease(18.1f, 20.84f, t);
}
CLASS V head(V p, float t) {
    V h = V{0, .625f, -.405f};
    return h + pitch(turn(p - h, -headturn(t)), look(t));
}
// The same flexural mode drives the tip, the wet contact line and the meniscus.
CLASS float strain(float t) { return .035f * ease(.85f, 3.21f, t) + .092f * ease(3.035f, 3.348f, t); }
CLASS float spring(float t) {
    float dt = max(0.f, t - 3.296f);
    return -.023f * ease(.83f, 3.15f, t) +
           .111f * (1.f - exp(-dt * 5.65f) * (cos(dt * 32.f) + .17656f * sin(dt * 32.f)));
}
CLASS V contact(float t) {
    float w = spring(t);
    return V{.006f + .155f * w, .201f + w, -2.149f + .14f * w};
}
CLASS V drop(float t) {
    float dt = max(t - 3.323f, 0.f);
    return contact(min(3.323f, t)) + V{.004f * sin(5 * t) - .19f * dt,
                                       -.183f - strain(t) - .424f * dt - 14.32f * dt * dt,
                                       -.022f + .006f * sin(t * 3.16f) - .128f * dt};
}
CLASS V angles(float t) {
    float a = max(0.f, t - 21.08f), f = airborne(t), b = beat(t);
    return V{
        -.124f * pulse((t - 21.082f) * 7.48f) + .008f * sin(t * 1.84f) +
            .083f * ease(18.7f, 20.25f, t) - .078f * pulse((t - 20.62f) * 5) +
            f * (.335f + .062f * sin(b + .3f) + .03f * sin(2.4f * a + .82f) + .13f * cos(a * 1.04f)),
        f * (.141f + .07f * sin(3.14f * a + .81f) + .29f * sin(a * 1.42f) - .22f * sin(a * .75f) -
             .32f * ease(4.f, 7.f, a)),
        .013f * sin(1.16f * t) + f * (.238f * cos(a * 1.48f) + .073f * sin(a * 2.67f + .51f) +
                                      .14f * sin(.89f * a) + .07f * sin(b - .4f))};
}
CLASS V insect(float t) {
    float a = max(t - 21.03f, 0.f), f = airborne(t), b = beat(t);
    float v = a * a / (.38f + a);
    V path =
        V{2.9f * (1 - cos(a * 1.42f)) - 3.8f * (1 - cos(a * .75f)) + 1.25f * v -
              3 * max(a - 5.6f, 0.f) * ease(5.6f, 9.6f, a),
          v * (5.4f + .85f * sin(a * .9f)) + (.19f + .052f * sin(1.7f * a)) * f * sin(b - 2.24f) +
              .033f * f * sin(2 * b - .657f) + .676f * ease(0.f, .458f, a) +
              .432f * ease(20.908f, 21.235f, t) + .5f * sin(a) * f,
          -v * (5.7f + .66f * a)};
    return breeze(min(21.03f, t)) +
           V{0,
             .613f + deflection(t) * .756f + .018f * sin(t * 2.3f) + .068f * ease(4.f, 8.f, t) -
                 .098f * pulse((t - 20.65f) * 5),
             -.069f * ease(5.6f, 9.f, t)} +
           path;
}
CLASS V transformBody(V p, float t) {
    V a = angles(t);
    return insect(t) + turn(roll(pitch(p - V{0, .613f, 0}, a.x), a.z), a.y);
}
CLASS V fold(V p, float t, float side, float hind) {
    float s = spread(t - .284f * side), x = p.x, z = p.z;
    float r = clamp((x - .16f) * .19f, 0.f, 1.1f);
    float tail = max(z - 2.06f, 0.f);
    float f = ease(20.73f, 21.159f, t), b = beat(t);
    float curl = (1.f - ease(10.15f, 16.12f, t + side * .22f)) * (1.f - f);
    // Bend along the length of the tail and add torsion around its midline.
    float twisted =
        (.52f * sin(z * 3.f + t * .8f + side * .38f) + .27f + curl * .55f) * ease(2.55f, 4.74f, z);
    float cable = ease(2.31f, 5.47f, z);
    float stream = beat(t - .047f * tail - .032f * side) - .28f * hind;
    twisted += cable * f * (.419f * sin(stream - .431f * tail) + .171f * side * cos(stream * .461f));
    float d = x - (1.466f + .294f * cos(z * 1.853f));
    x += d * (cos(twisted) - 1) + tail * (.082f * sin(t * 1.7f - z + side * .79f) - curl * .094f);
    float y =
        p.y + sin(twisted) * d + tail * (.135f * sin(z * 1.87f - t * 1.76f + side * .42f) + .05f);
    y += curl * tail * tail * .099f;
    y += f * cable * (.224f * sin(stream - 1.845f) - .203f * sin(b - .821f));
    x +=
        f * cable * (.138f * sin(stream - .069f * tail) + .084f * side * cos(.46f * stream - 1.131f));
    z -= f * cable * (.119f + .103f * cos(stream - .5f));
    z -= curl * .063f * tail * tail;
    float sweep =
        mix(.585f, .011f, hind) * (1.f - s) + .055f * sin(t * 1.83f + .5f * side) +
        f * (.124f + .173f * cos(b - r * .91f - .061f * hind) + .044f * side * sin(.34f * b - .322f));
    // A flexible tail streams aft while the load-bearing part sweeps forward.
    // Reducing its lateral sweep keeps the two filaments on opposite sides.
    sweep *= 1.f - f * cable * .691f;
    float pivot = .19f, za = mix(mix(-.255f, .12f, hind), -.04f, f);
    V arm = turn(V{x - pivot, y, z - za}, sweep);
    float lag = (.552f * r * r + .154f * z + .139f * hind + .143f * tail) *
                (1.f + .094f * cos(.24f * b + side * .732f));
    float rest = mix(.868f, .41f, hind) * (1 - s) + .146f + .05f * sin(1.38f * t + .44f * side - r) +
                 .045f * sin(3.34f * t + .72f * side - z);
    rest += .19f * pulse((t - 18.43f - .16f * side) * 2.1f) - .105f * ease(19.5f, 20.6f, t);
    float flex = .127f * pulse((t - 16.44f - .32f * side) * 2.91f) -
                 .036f * pulse((t - 17.12f - .21f * side) * 3.1f);
    rest += flex * (1.f - hind * .33f) * r + .044f * side * ease(15.f, 18.3f, t);
    float pressure = 1.f - .166f * pulse((t - 25.748f) * 3.3f) - .205f * pulse((t - 28.262f) * 4.f);
    float stroke = .216f +
                   pressure * (1.004f + .083f * cos(.34f * b + side * 1.37f)) *
                       sin(b - lag + .091f * side + .063f * sin(.35f * b + side * 1.6f)) +
                   .077f * sin(2 * b - 2 * lag);
    float restLimit = .095f - .994f * ease(21.298f, 21.84f, t);
    float raw = mix(rest, stroke, f);
    float angle = .5f * (raw + restLimit + sqrt(sq(raw - restLimit) + .0081f));
    float bend = .055f * sin(z * 1.7f - t * 2.3f) * r - .069f * r * r;
    arm.y += arm.x * bend - f * .124f * hind +
             ease(21.25f, 21.91f, t) *
                 (.101f * sin(b - z * .8f) * z - .087f * z - .16f * tail * cos(.74f * b - z * 1.28f));
    arm.y +=
        f * r * ((z - .061f) * .131f * cos(b - lag - .381f) + .115f * sin(b - 2.f * lag - .72f)) +
        .055f * r * flex;
    V q = roll(arm, angle);
    float soft = .5f * (q.x + .144f + sqrt(sq(q.x - .144f) + .116f));
    q.x = mix(q.x, soft, hind * f * ease(1.15f, 2.6f, z));
    q.y += ease(1.1f, 4.64f, z) * .261f * pulse((t - 21.095f) * 7.3f);
    return V{side * (q.x + pivot), .827f - hind * .112f * (1 - f) + q.y, q.z + za};
}
