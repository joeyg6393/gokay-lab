static float vpow(float a) { return pow(max(a - .5f, 0.f), 2.f); }
static Q q(V v, float w) { return Q{v.x, v.y, v.z, w}; }
Frame shot(int w, int h, float t, int i, int count) {
    Frame u = {};
    float height, dist, focus, diam, exposure = .904f, tilt = 0, light = 1;
    V eye, aim, offset;
    V moth = insect(t), dr = breeze(t);
    float a = t;
    int k = 0;
    if (t < 4.5f) {
        float f = ease(2.84f, 4.78f, t), rack = ease(3.25f, 4.37f, t);
        V d = dr + V{.006, .027, -2.166}, face = transformBody(head(V{-.185f, .618f, -.688f}, t), t);
        aim = mix2(d, face, .232f + .647f * f) +
              V{.027f - .117f * t * .21f, -.028f - .072f * pulse((t - 3.14f) * 2.16f), .086};
        offset = turn(V{0, -.28f + .171f * a, -5.05f}, -.53f - .084f * a);
        height = 1.088f + .158f * t;
        diam = .317f - .093f * rack;
        focus = dot(mix2(d, face, rack) - aim, normalize(offset)) + .019f +
                (.052f + .031f * sin(1.97f * t)) * (1 - rack);
        tilt = .13f - .045f * f;
    } else if (t < 9.5f) {
        k = 1;
        a -= 4.5;
        float dolly = ease(-1.37f, 5.92f, a);
        V iris = transformBody(head(V{.191f, .614f, -.673f}, t), t);
        offset = turn(V{0, .571f - .273f * dolly + .372f * sin(PI * dolly), -4.85f},
                      1.346f - .54f * dolly);
        aim = iris + V{.05f, .065f + .133f * dolly, -.122f - .116f * dolly};
        height = .618f + 1.495f * sq(dolly) + .061f * dolly;
        diam = .192f + .064f * sin(PI * dolly);
        focus = dot(iris - aim, normalize(offset)) + .105f + .012f * sin(a * 2.11f) +
                .041f * pulse((a - 1.89f) * 3.2f);
        tilt = .149f - .247f * dolly;
    } else if (t < 19.75f) {
        k = 2;
        a -= 9.5;
        float f = ease(-.196f, 4.87f, a);
        V detail = fold(V{2.445, .085, -.38}, t, 1, 0);
        V tail = fold(V{1.74, 0, 2.88}, t, 1, 1);
        aim = transformBody(mix2(detail, tail, .046f + .73f * f), t);
        offset = turn(V{0, 7.5f, 3.8f}, 1.427f - .185f * a);
        height = 1.253f + 5.87f * f;
        diam = .156f;
        focus = dot(transformBody(detail, t) - aim, normalize(offset)) * (1 - f) + .047f;
        tilt = -.65f + .469f * f;
        float lift = ease(.925f, 5.58f, a);
        float arch = ease(2.08f, 11.71f, a);
        float cradle = ease(4.38f, 11.01f, a);
        aim = mix2(aim, moth + V{.344f - .578f * arch, .36, 1.84f + .17f * arch - .605f * cradle},
                   lift);
        offset =
            mix2(offset,
                 turn(V{0, 14.9f - 2.1f * cradle, 7.784f - 3.861f * sin(PI * arch) + 5.22f * cradle},
                      1.57f - .255f * a),
                 lift);
        height = mix2(height, 8.87f + 1.917f * arch - .537f * cradle, lift);
        diam = mix2(diam, .455f, lift);
        exposure *= .655f + .345f * ease(.17f, 2.48f, a);
        focus = mix2(focus, .535f - .329f * arch + .305f * cradle, lift);
        tilt = mix2(tilt, .434f - .822f * arch, lift);
    } else if (t < 23.5f) {
        k = 4;
        a -= 19.75;
        float f = ease(.238f, 3.67f, a);
        V tracked = mix2(moth, insect(t - .087f), .5f * ease(1.152f, 1.776f, a));
        aim = tracked + V{.08f,
                          .725f + .765f * pulse((a - 1.491f) * 2.632f) - .42f * f -
                              .259f * pulse((a - 1.82f) * 5.67f),
                          .93f};
        offset = turn(V{0, 2.12f + 1.95f * f, -12.4f}, 1.054f + .204f * a);
        height = 5.36f + 9.42f * f + 2.231f * pulse((a - 1.51f) * 2.143f) +
                 .674f * pulse((a - 1.933f) * 2.11f) + .891f * pulse((a - 2.309f) * 2.51f);
        diam = .449f;
        focus = .38f;
        tilt = -.145f + .16f * f;
    } else {
        k = 5;
        a -= 23.5;
        float f = ease(0.f, 6.6f, a);
        V chase = mix2(moth, insect(t - .176f), .58f);
        aim = chase + V{1.617f * sin(a * .831f) - 2.84f * f, .381f + .83f * f, .74f};
        offset = turn(V{0, 5.32f - 12.49f * f, 15.3f + vpow(a) * .89f}, -.46f + .124f * a);
        height = 12.244f + 1.896f * f + .409f * vpow(a);
        diam = .587f;
        focus = 0;
        tilt = .128f * cos(a * .99f);
        light = 1 + .19f * f;
    }
    eye = aim + offset;
    V dir = normalize(-offset), right = normalize(cross(dir, V{0, 1, 0})), up = cross(right, dir);
    dist = length(offset);
    u.size = Q{float(w), float(h), t, float(k)};
    u.eye = q(eye, dist - focus);
    float sx = fmod(.5f + (i - (count - 1) * .5f) * .618033989f + count, 1.f) - .5f;
    float sy = (i + .5f) / count - .5f;
    u.right = q(right * cos(tilt) + up * sin(tilt), sx);
    u.up = q(up * cos(tilt) - right * sin(tilt), sy);
    u.dir = q(dir, height / dist);
    u.origin = q(moth, 1.f / count);
    u.drift = q(dr, diam);
    u.sun = q(normalize(V{-.82, .578, -.319}), light);
    float radius = count > 1 ? sqrt((i + .5f) / count) : 0.f;
    float phi = i * 2.39996323f;
    u.lens = Q{height, exposure, radius * cos(phi), radius * sin(phi)};
    return u;
}
