// Static rest meshes. Each material is attached to a moving coordinate system.
#include <random>
#include <array>
using std::vector;
static constexpr float PI = 3.14159265359f;
using P = simd_float2;
static std::mt19937 seed(22107);
float R() { return float(seed() >> 8) / 16777216.f; }
float rnd(float x) { return (2 * R() - 1) * x; }
float rad(float r) { return sqrt(R()) * r; }
struct Vertex {
    V pos, n;
    Q attr;
    Q aux;
};
struct Mesh {
    vector<Vertex> v;
    vector<unsigned> idx;
    template <class G> void grid(int m, int n, G fn, bool norm = false) {
        unsigned k = v.size();
        for (int i = 0; i <= m; i++)
            for (int j = 0; j <= n; j++)
                v.push_back(fn(i / float(m), j / float(n)));
        for (int i = 0; i <= m; i++)
            for (int j = 0; j <= n; j++) {
                unsigned a = k + i * (n + 1) + j, b = a + n + 1;
                if (norm) {
                    auto u = v[i < m ? b : a].pos - v[i ? a - n - 1 : a].pos,
                         w = v[j < n ? a + 1 : a].pos - v[j ? a - 1 : a].pos;
                    auto N = cross(u, w);
                    if (length_squared(N) > 1.e-15f)
                        v[a].n = normalize(N);
                }
                if (i < m && j < n)
                    idx.insert(idx.end(), {a, b, a + 1, a + 1, b, b + 1});
            }
    }
};
enum Material {
    FORE = 1,
    HIND,
    FUR,
    IVORY,
    EYE,
    CHITIN,
    COMB,
    RACHIS,
    BLADE,
    PEARL,
    WATER,
    BROW,
    BRISTLE,
    VELVET,
    MOULD
};
Mesh wings, body, plant, nearby, fuzz, water, back;
V perpendicular(V n) { return normalize(cross(n, fabs(n.y) < .8 ? V{0, 1, 0} : V{0, 0, 1})); }
template <class A> A mix2(A a, A b, float t) { return a + (b - a) * t; }
template <class A> A spline(const vector<A> &pts, float t) {
    t = clamp(t, 0.f, 1.f) * (pts.size() - 1);
    int k = int(t), m = pts.size() - 1;
    float x = t - k;
    A a = pts[std::max(0, k - 1)], b = pts[k], c = pts[std::min(k + 1, m)],
      d = pts[std::min(k + 2, m)];
    return b + .5f * x * ((c - a) + x * ((2 * a - 5 * b + 4 * c - d) + x * (3 * b - 3 * c + d - a)));
}
template <class G>
void tube(Mesh &m, int type, int seg, int sides, G fn, float tag = 0, float val = 0) {
    V axis = {1, 0, 0};
    m.grid(seg, sides, [&](float u, float v) {
        Q p = fn(u);
        V T = normalize(fn(min(1.f, u + .001f)).xyz - fn(max(0.f, u - .001f)).xyz);
        if (v == 0)
            axis = u == 0 ? perpendicular(T) : normalize(axis - dot(axis, T) * T);
        V n = axis * cos(2 * PI * v) + cross(T, axis) * sin(2 * PI * v);
        return Vertex{p.xyz + n * p.w, n, Q{u, v, float(type), tag}, Q{val, 0, 0, 0}};
    });
}
void stick(Mesh &m, int type, V a, V b, float r, float rr, float tag = 0, float val = 0, int n = 9) {
    tube(
        m, type, 5, n,
        [=](float t) {
            V p = mix2(a, b, t);
            return Q{p.x, p.y, p.z, mix2(r, rr, t) * (.94f + .16f * cos(t * 2 * PI))};
        },
        tag, val);
}
void oval(Mesh &m, int type, V c, V r, float tag = 0, float val = 0, int seg = 24, float tilt = 0) {
    m.grid(seg, seg * 2, [&](float u, float v) {
        float a = u * PI, b = 2 * PI * v;
        V n = V{sin(a) * cos(b), sin(a) * sin(b), -cos(a)};
        return Vertex{c + pitch(n * r, tilt), pitch(normalize(n / r), tilt),
                      Q{u, v, float(type), tag}, Q{val, 0, 0, 0}};
    });
}
// Smooth splines painted in physical space. R = raised vein, G = distance
// from hem, B = width-normalized costa, A = secondary colour field.
const int density = 242, AW = 6 * density, AH = 8 * density;
vector<unsigned char> relief;
unsigned char *pix(int wing, int i, int j) { return &relief[4 * ((wing * AH + j) * AW + i)]; }
void stamp(int wing, P p, float radius, int c) {
    P center = (p + P{0, 2}) * density - .5f;
    float lim = radius * density * (c == 1 ? 1.f : 1.85f);
    for (int j = std::max(0, int(center.y - lim)); j <= std::min(AH - 1, int(center.y + lim)); j++)
        for (int i = std::max(0, int(center.x - lim)); i <= std::min(AW - 1, int(center.x + lim));
             i++) {
            float dist = length(P{float(i), float(j)} - center) / density / radius;
            if (dist > 1.85f)
                continue;
            unsigned char *z = pix(wing, i, j) + c;
            float b = c == 1 ? 1.f - dist : c == 2 ? 1.f - dist * .538f : 1.f - dist * .55f;
            *z = std::max(*z, (unsigned char)(255 * max(0.f, b)));
        }
}
void vein(int wing, float r, vector<P> path, int c = 0) {
    int n = 0;
    for (int i = 1; i < path.size(); i++)
        n += length(path[i] - path[i - 1]) * density * .86f;
    for (int i = 0; i <= n; i++) {
        float t = float(i) / n;
        stamp(wing, spline(path, t), r * (1 - .52f * t), c);
    }
}
vector<P> fa = {P{.118, -.48},   P{.51, -.675},  P{1.08, -.77},   P{1.86, -.88},   P{2.63, -1.03},
                P{3.48, -1.164}, P{4.24, -1.21}, P{4.94, -1.265}, P{5.425, -1.48}, P{5.525, -1.485}};
vector<P> fb = {P{.13, .16},    P{.64, .49},   P{1.21, .79},  P{1.97, 1.069}, P{2.62, 1.182},
                P{3.45, 1.081}, P{4.23, .838}, P{4.95, .246}, P{5.42, -.73},  P{5.525, -1.485}};
vector<P> ha = {P{.156, .01},   P{.142, .37},   P{.205, .812},  P{.341, 1.4},   P{.55, 1.94},
                P{.947, 2.29},  P{1.346, 2.56}, P{1.46, 2.84},  P{1.324, 3.22}, P{1.107, 3.73},
                P{.932, 4.236}, P{.965, 4.77},  P{1.237, 5.21}, P{1.58, 5.49}};
vector<P> hb = {P{1.45, -.14},  P{2.41, .04},    P{3.12, .305}, P{3.516, .736},  P{3.506, 1.254},
                P{3.248, 1.83}, P{2.824, 2.323}, P{2.27, 2.73}, P{1.883, 3.194}, P{1.588, 3.76},
                P{1.472, 4.28}, P{1.464, 4.794}, P{1.49, 5.16}, P{1.58, 5.49}};
P edge(int wing, float t, int outer) {
    P p = spline(wing ? (outer ? hb : ha) : (outer ? fb : fa), t);
    float e = sin(PI * t);
    float q = (.018f * sin(11 * 2 * PI * t + .34f) + .007f * sin(2 * PI * t * 24) +
               .004f * sin(2 * PI * t * 56.4f)) *
              e;
    if (wing)
        p.x += q;
    else
        p.y += outer ? q : q * .28f;
    return p;
}
void paint() {
    relief.assign(size_t(AW) * AH * 8, 0);
    for (int w = 0; w < 2; w++)
        for (int k = 0; k <= 1350; k++) {
            float t = k / 1350.f;
            for (int j = 0; j <= 1; j++) {
                P p = edge(w, t, j);
                stamp(w, p, .138f, 1);
                if (!j && !w)
                    stamp(0, p, .051f + .108f * sq(1 - t) + .013f * sin(t * 32), 2);
                if (w && j)
                    stamp(1, p, .014f + .035f * ease(.48f, .81f, t), 2);
            }
        }
    vein(0, .044,
         {P{.14, -.38}, P{.93, -.39}, P{1.9, -.48}, P{2.64, -.59}, P{3.7, -.865}, P{4.79, -1.065},
          P{5.47, -1.419}});
    vein(0, .034,
         {P{.35, -.21}, P{1.3, -.188}, P{1.94, -.21}, P{2.25, -.25}, P{2.48, -.12}, P{2.71, -.26},
          P{2.81, -.61}});
    vein(0, .025, {P{2.61, -.58}, P{3.67, -.612}, P{4.83, -.703}, P{5.44, -.884}});
    vein(0, .021, {P{3.54, -.601}, P{4.26, -.44}, P{5.306, -.36}});
    vein(0, .019, {P{2.745, -.35}, P{3.22, -.324}, P{4.1, -.169}, P{5.14, .009}});
    vein(0, .023, {P{2.525, -.119}, P{3.13, .048}, P{4.04, .273}, P{4.79, .48}});
    vein(
        0, .033,
        {P{.176, -.154}, P{1.21, .003}, P{1.84, .041}, P{2.364, -.012}, P{3.53, .558}, P{4.25, .85}});
    vein(0, .02, {P{1.956, .034}, P{2.38, .29}, P{3.04, .716}, P{3.59, 1.078}});
    vein(0, .025, {P{.52, -.045}, P{1.34, .314}, P{2.09, .697}, P{3.01, 1.19}});
    vein(0, .02, {P{.28, .043}, P{1.16, .577}, P{2.19, 1.142}});
    vein(0, .017, {P{.33, .15}, P{1.46, .932}});
    vein(0, .037, {P{.1, -.47}, P{1.126, -.57}, P{2.2, -.65}, P{2.57, -.6}}, 3);
    vein(1, .037, {P{.21, .19}, P{.83, .689}, P{1.66, 1.162}, P{2.467, 1.33}, P{3.48, 1.52}});
    vein(1, .024, {P{1.45, 1.061}, P{2.287, 1.06}, P{3.55, 1.115}});
    vein(1, .026, {P{.19, .198}, P{.84, .481}, P{2, .785}, P{3.55, .708}});
    vein(1, .026,
         {P{.287, .32}, P{1, .98}, P{1.46, 1.36}, P{1.615, 1.704}, P{1.902, 1.85}, P{2.135, 1.588},
          P{2.075, 1.29}});
    vein(1, .02, {P{2.118, 1.477}, P{2.58, 1.66}, P{3.215, 1.915}});
    vein(1, .021, {P{1.96, 1.818}, P{2.264, 2.045}, P{2.75, 2.42}});
    vein(1, .021, {P{1.72, 1.79}, P{1.867, 2.27}, P{2.21, 2.81}});
    vein(1, .031, {P{.189, .27}, P{.856, 1.341}, P{1.346, 1.881}, P{1.672, 2.432}, P{1.806, 3.421}});
    vein(
        1, .024,
        {P{.17, .36}, P{.636, 1.42}, P{1.311, 2.346}, P{1.63, 2.978}, P{1.24, 4.223}, P{1.48, 5.41}});
    vein(1, .018, {P{.18, .488}, P{.454, 1.503}, P{.816, 2.22}});
    // Additional forks divide unequal marginal cells, with a pair of folds
    // entering each of the twisted filaments of the hindwings.
    vein(0, .017, {P{4.64, -1.039}, P{4.934, -1.132}, P{5.432, -1.429}});
    vein(0, .015, {P{4.41, -.655}, P{4.819, -.494}, P{5.335, -.454}});
    vein(0, .013, {P{3.917, -.212}, P{4.274, -.132}, P{4.871, .263}});
    vein(0, .011, {P{3.586, .163}, P{3.941, .392}, P{4.337, .749}});
    vein(0, .012, {P{2.967, .695}, P{3.066, .859}, P{3.211, 1.161}});
    vein(0, .012, {P{2.23, .767}, P{2.452, .836}, P{2.782, 1.176}});
    vein(1, .014, {P{2.564, .792}, P{2.974, .935}, P{3.545, .977}});
    vein(1, .012, {P{2.472, 1.332}, P{2.768, 1.42}, P{3.335, 1.734}});
    vein(1, .012, {P{2.281, 2.054}, P{2.433, 2.29}, P{2.538, 2.532}});
    vein(1, .013, {P{1.802, 3.231}, P{1.551, 3.729}, P{1.373, 4.424}, P{1.405, 5.06}});
    vein(1, .009, {P{1.354, 2.392}, P{1.513, 2.857}, P{1.045, 4.191}, P{1.231, 5.112}});
    // True forward visibility through the transparent cells requires the hind pair first.
    auto original = seed;
    for (int w = 1; w >= 0; w--)
        for (float s : {-1.f, 1.f}) {
            auto surface = [&](float t, float q) {
                P a = edge(w, t, 0), b = edge(w, t, 1);
                P p = mix2(a, b, q);
                float height = .113f * sin(PI * q) * sin(PI * t) +
                               .004f * sin(29 * t + q * 8 + s * .58f) + .0026f * sin(q * 32 + t * 7) +
                               .0011f * sin(63 * q - 11 * t + 1.3f * sin(t * 14));
                float corr =
                    .78f * sin(t * 251.f + s) + .41f * sin(389 * t + .37f * s) + .28f * sin(91.f * t);
                float damage = .0035f * corr;
                if (s > 0) {
                    damage -=
                        w ? .042f * pulse((t - .353f) * 171.f)
                          : .073f * pulse((t - .698f) * 137.f) + .041f * pulse((t - .712f) * 298.f);
                } else
                    damage -=
                        w ? .029f * pulse((t - .461f) * 241.f) : .048f * pulse((t - .834f) * 246.f);
                damage *= .86f + .131f * cos(953 * t);
                P direction = normalize(b - a + P{1e-6, 1e-6});
                p += direction * damage * pow(q, 11.f);
                float y = height * smoothstep(.15f, 1.f, p.x) - w * .064f * t + .031f * s * t * q;
                return V{p.x, y, p.y};
            };
            wings.grid(
                w ? 217 : 228, 52,
                [&](float t, float q) {
                    return Vertex{surface(t, q), V{0, 1, 0}, Q{t, q, float(w + 1), s}, Q{0, 0, 0, 0}};
                },
                true);
            // Overlapping narrow, powder-bearing scales project beyond the membrane.
            for (int k = 0; k < (w ? 2060 : 1610); k++) {
                float t = .023f + .963f * R(), q = w && R() < .46f ? 0 : 1;
                V p = surface(t, q);
                V dir = normalize(p - surface(t, .99f * q + .005f));
                V axis = normalize(surface(t + .00047f, q) - surface(t - .00047f, q));
                float shear = .49f + .26f * sin(16 * t + s);
                V out = normalize(dir + axis * shear + V{rnd(.11f), rnd(.245f), rnd(.17f)});
                float len =
                    (.007f + .034f * R()) * (.85f + .35f * sin(t * 43) + .147f * sin(t * 277));
                float r = .001f + .0031f * R(), hue = .06f + .92f * R();
                int start = wings.v.size();
                for (float j : {-.29f, .73f, 1.f})
                    for (float h : {-1.f, 1.f}) {
                        V at = p + out * (len * j) + axis * (h * r * (j < 1 ? .928f : .274f));
                        wings.v.push_back(
                            {at, V{0, 1, 0}, Q{t, q, float(w + 1), s}, Q{hue, 0, 0, 0}});
                    }
                for (int j = 0; j < 4; j++)
                    wings.idx.insert(wings.idx.end(), {unsigned(start + j), unsigned(start + j + 1),
                                                       unsigned(start + j + 2)});
            }
        }
    seed = original;
}
// Fern pinnules share the same surface evaluator as the tarsal contact points.
V spine(float z) {
    return V{.03f * sin(1.45f * z) * min(abs(z), 2.f),
             -.024f * z * z + .34f * pulse((z + 2.34f) * 1.36f), z};
}
V leaf(int j, float side, float u, float v) {
    float z = -1.7f + j * .471f + (side < 0 ? .139f : 0);
    float l = (.49f + 3.41f * ease(-2.63f, .92f, z)) * (1 + .086f * sin(j * 3.44f + side));
    float ph = j * 1.694f + side * 2.1f;
    float k = u * PI;
    float cut = u * (7.44f + 2.17f * sin(ph) + 1.8f * l) + .34f * sin(18 * u + ph) +
                .16f * sin(37 * u + ph) + v * .12f;
    float torn = .034f * sin(11.6f * cut + ph) + .026f * sin(u * 163 + ph) -
                 .187f * pow(.5f + .5f * sin(6.28f * cut), 3.f);
    float w = (.25f + .157f * ease(-1.85f, .28f, z)) * pow(sin(min(3.1415f, k)) + .00005f, .54f) *
              (1.38f - .8f * u);
    w *= v * (1 + torn * abs(v));
    float curl = ease(.61f, 1.f, u);
    V p = spine(z);
    p += V{side * (u * l * .884f - .214f * curl + w * .34f),
           .20f * sin(k) - .124f * u * l + .28f * sin(k * 1.54f + ph) * u + .11f * curl * sin(ph * 6),
           -u * l * (.43f + .22f * sin(ph)) + .162f * sin(k) + w};
    p.y += w * (.33f * sin(k * 1.8f + ph) - .15f) + abs(w) * .35f +
           .025f * sin(u * 37.f + ph + v * 2.2f) * abs(v) + .046f * exp(-abs(v) * 13.f);
    return p;
}
V legend[6];
void frond(Mesh &m, int count, V center, float angle, float scale, float tip, bool principal) {
    auto put = [=](V p) {
        p.y += tip * p.z;
        return turn(p * scale, angle) + center;
    };
    tube(m, RACHIS, count * 6, principal ? 20 : 8, [&](float u) {
        V p = put(spine(-1.961f + u * (count * .471f + .293f)));
        return Q{p.x, p.y, p.z, scale * (.023f + .129f * sqrt(u))};
    });
    for (int j = 0; j < count; j++)
        for (float s : {-1.f, 1.f}) {
            float rn = R();
            m.grid(
                principal ? 81 : 26, principal ? 11 : 5,
                [&](float u, float v) {
                    V p = put(leaf(j, s, u, v * 2 - 1));
                    return Vertex{p, V{0, 1, 0}, Q{u, 2 * v - 1, float(BLADE), rn}, Q{0, 0, 0, 0}};
                },
                true);
            if (!principal)
                continue;
            for (int k = 0; k < 11; k++) {
                float u = R() * .91f + .048f, v = rnd(.86f), r = .004f + .052f * pow(R(), 5.f);
                V p = leaf(j, s, u, v);
                if (length(p - V{0, 0, -2.16f}) < .55f)
                    continue;
                oval(water, PEARL, p + V{0, r * .29f, 0}, V{r, r * .864f, r}, 0, 0,
                     r > .039f ? 9 : 5);
            }
        }
}
V endLeaf(float t, float a) {
    float l = sin(PI * t), indent = .5f + .5f * sin(t * 43 + 1.34f * a + 1.25f * sin(17 * t) +
                                                    .34f * sin(26 * t + 4 * a));
    float notch = .18f * pow(indent, 5.f) + .087f * pulse((t - .761f - .013f * a) * 54.f);
    float w =
        (.278f - .074f * t) * pow(max(0.f, l), .562f) * (1.f - notch + .017f * sin(211 * t + 2 * a));
    V pt = mix2(spine(-1.534f), V{0, .188f, -2.166f}, t);
    pt += V{-.092f * l + .117f * t * l + (.069f + a) * w,
            .146f * l + a * w * (.31f * sin(t * 4.f) + .386f) + abs(a) * w * .178f +
                .015f * l * exp(-abs(a) * 10.f),
            -.094f * w * a - .021f * abs(a) * l * indent};
    pt.y += .012f * sin(t * 35 + 1.83f * a) * l * abs(a) + .009f * abs(a) * l * indent;
    return pt;
}
void fern() {
    plant.grid(
        151, 29,
        [&](float t, float v) {
            return Vertex{endLeaf(t, 2 * v - 1), V{0, 1, 0}, Q{t, 2 * v - 1, float(BLADE), .668},
                          Q{0, 0, 0, 0}};
        },
        true);
    for (int i = 0; i < 24; i++) {
        float u = R() * .58f + .271f, v = rnd(.814f), r = .0021f + .018f * pow(R(), 4.f);
        oval(water, PEARL, endLeaf(u, v) + V{0, r * .28f, 0}, V{r, .72f * r, r}, 0, 0, 7);
    }
    frond(plant, 23, V{0, 0, 0}, 0, 1, 0, true);
    for (int i = 0; i < 15; i++) {
        float a = i * 2.4f, r = 6 + R() * 10;
        frond(nearby, 15, V{r * sin(a), -4.1f - rnd(2.4f), r * cos(a)}, a + rnd(.4f),
              .91f + .75f * R(), rnd(.29f), false);
    }
    // A moving lathe surface includes the thinning thread and its retained lobe.
    for (int k = 0; k <= 1; k++)
        water.grid(k ? 39 : 95, k ? 53 : 130, [=](float u, float v) {
            float a = PI * u, theta = 2 * PI * v;
            V p = V{sin(a) * cos(theta), -cos(a), sin(a) * sin(theta)};
            return Vertex{p, p, Q{u, v, float(WATER), float(k)}, Q{0, 0, 0, 0}};
        });
    for (int i = 0; i < 96; i++) {
        float u = .43f + .548f * R(), v = (i % 2 ? 1.f : -1.f) * (.83f + .17f * R());
        float r = .0014f + .006f * pow(R(), 5.f);
        oval(water, PEARL, endLeaf(u, v) + V{0, r * .113f, 0}, V{r, r * .63f, r}, 0, 0, 5);
    }
}
void hair(V a, V b, V n, float r, float tag, float val, int type) {
    // Check the entire fibre in ellipsoid space before the portrait lens sees it.
    // A blade rooted beneath the cornea would leave an isolated tip in the reflection.
    float buried = 0;
    if (tag == 1) {
        V eye = V{copysignf(.19f, a.x), .611f, -.672f};
        V radii = V{.123f, .131f, .116f};
        V x = (a - eye) / radii, delta = (b - a) / radii;
        float closest = clamp(-dot(x, delta) / max(.000001f, dot(delta, delta)), 0.f, 1.f);
        if (length(x + closest * delta) < .8f)
            buried = 1;
    }
    V tangent = normalize(b - a);
    V w = normalize(cross(tangent, n) + V{1e-6, 1.3e-6, 1.8e-6});
    V ribbon = normalize(w + .51f * sin(81 * val) * n);
    float arch = .094f + .113f * sin(34.f * val + 16.f * a.x);
    float hook = .095f * sin(64 * val + a.z * 12);
    unsigned k = fuzz.v.size();
    int seg = (length(b - a) > .099f ? 4 : 2);
    for (int i = 0; i <= seg; i++) {
        float t = i / float(seg);
        for (float j : {-1.f, 1.f}) {
            V p = mix2(a, b, t) + (arch * n + hook * w) * length(b - a) * sin(PI * t) +
                  r * j * ribbon * (1. - .951f * t * t) * (.671f + .42f * sin(3.61f * t));
            fuzz.v.push_back(
                Vertex{p, n, Q{t, j, float(type), tag}, Q{val, buried, tangent.x, tangent.z}});
        }
    }
    for (int i = 0; i < 2 * seg; i++)
        fuzz.idx.insert(fuzz.idx.end(), {k + i, k + i + 1, k + i + 2});
}
void tuft(V c, V size, int count, float len, int type, float tag, V dir) {
    oval(body, type, c, size, tag, 0, 21);
    for (int j = 0; j < count*.67f; j++) {
        float a = 2 * PI * R(), z = rnd(1), r = sqrt(1.f - z * z);
        V n = V{r * cos(a), r * sin(a), z}, N = normalize(n / size);
        V start = c + size * n;
        float whorl = sin(16 * n.x + 7 * n.z + sin(21 * n.y)) + cos(8 * n.y - 8 * n.z);
        float clump = .712f * sin(21 * n.x + 3 * sin(3 * n.z) + 7 * n.y) * cos(10 * n.y - 6 * n.z) +
                      .36f * sin(43 * n.x - 29 * n.y + 2 * whorl) * cos(26 * n.z + 17 * n.x);
        float flock = .5f + .5f * cos(36 * n.x - 22 * n.y + whorl * 3);

        V tangent = dir + V{rnd(.21f) + .84f * clump, rnd(.23f) + .47f * sin(10 * n.z + 11 * n.x),
                            rnd(.31f) + .22f * whorl};
        if (tag == 1 && len > .065f) {
            tangent += V{1.16f * n.x, -.87f + 1.28f * n.y, .56f - .4f * n.y};
            tangent.z += 1.51f * ease(.1f, .87f, abs(n.x));
            V from = (start - V{copysignf(.19f, start.x), .611, -.672}) / V{.123, .131, .116};
            if (length(from) < 1.53f) {
                tangent += (from * 1.52f + V{.053f, from.z * .67f, -from.y * .673f}) *
                           ease(1.53f, .9f, length(from));
            }
        }
        V g = normalize((.313f + .514f * flock + .315f * R()) * N + (tangent - dot(tangent, N) * N));
        float spike = R();
        float l = (.39f + R() * .91f) * len * (.96f + .41f * clump) * (1 + 1.28f * pow(spike, 24.f)) *
                  (.76f + .43f * flock);
        hair(start - .007f * N, start + l * g, N,
             (.000334f + R() * .00194f) * (1 - .6f * pow(spike, 21.f)), tag, R(),
             type == BROW ? BRISTLE : FUR);
    }
}
V stalk(float s, float t) {
    return V{s * (.111f + t * (1.18f - .412f * t + .051f * s) + .024f * sin(7.6f * t)),
             .798f + .504f * sin(2.48f * t) + t * (.021f + .041f * s),
             -.668f - .74f * t - .305f * t * t};
}
void animal() {
    tuft(V{0, .615, 0}, V{.311, .293, .528}, 22100, .124, IVORY, 0, V{0, .18, 1});
    for (int j = 0; j < 8; j++) {
        float r = .253f - .015f * j - .067f * ease(4, 7, j);
        tuft(V{0, .569f - .048f * j + .0038f * j * j, .473f + .22f * j},
             V{r, .91f * r, .27f - .012f * j}, 1680, .071, IVORY, 0, V{0, 0, 1});
    }
    tuft(V{0, .636, -.553}, V{.246, .204, .241}, 28300, .074, IVORY, 1, V{0, .91, -.5});
    tuft(V{0, .848, -.346}, V{.304, .076, .116}, 5500, .063, BROW, 0, V{0, 0, -1});
    for (float s : {-1.f, 1.f}) {
        tuft(V{.212f * s, .714f, -.067f}, V{.147, .159, .326}, 4810, .108, IVORY, 0,
             V{s * .43f, 0, 1});
        // Swept tegulae overlap the collar at the hinged base of each forewing.
        tuft(V{.238f * s, .784f, -.262f}, V{.097, .081, .154}, 2290, .078, BROW, 0,
             V{s * .6f, -.181f, .97f});
        tuft(V{.199f * s, .702f, -.377f}, V{.061, .107, .119}, 2160, .092, IVORY, 0,
             V{s * .07f, .512f, 1.f});
        V e = {.19f * s, .611f, -.672f};
        oval(body, BROW, e + V{-.02f * s, 0, .012f}, V{.096, .116, .1}, 1);
        for (int k = 0; k < 4200; k++) {
            float a = 2 * PI * R(), radius = .120f + .035f * R() + .004f * sin(7 * a);
            V d = V{s * .64f * cos(a), sin(a), .604f * cos(a)};
            V spread = V{s * .78f, 0, -.78f};
            V p = e + radius * d + spread * (-.041f + R() * .067f);
            V q = normalize(d * (.412f + rnd(.467f)) + spread +
                            V{rnd(.29f), rnd(.3f) + .411f * cos(a), rnd(.21f) - .281f * sin(a)});
            hair(p, p + (.012f + .041f * R() + .044f * pow(R(), 15.f)) * q,
                 normalize(.72f * d + spread), .00048f + R() * .00087f, 1, R(),
                 R() > .38f + .36f * cos(a - .75f) ? BRISTLE : FUR);
        }
        oval(body, EYE, e, V{.123, .131, .116}, 1, s, 74);
        tuft(V{.052f * s, .531f, -.755f}, V{.048, .044, .079}, 1250, .031, IVORY, 1,
             V{.14f * s, .37f, -1.f});
        tuft(V{.071f * s, .512f, -.764f}, V{.022, .017, .066}, 590, .017, BROW, 1,
             V{.08f * s, .61f, -1.f});
        oval(body, CHITIN, stalk(s, 0), V{.035, .045, .039}, 1);
        tube(
            body, COMB, 306, 12,
            [&](float u) {
                V p = stalk(s, u);
                return Q{p.x, p.y, p.z,
                         (.003f + .0116f * (1 - u)) *
                             (1.f + .093f * cos(2 * PI * (58 * u - .51f * sin(19 * u + s))))};
            },
            s, 0);
        for (int j = 1; j <= 54; j++) {
            float u =
                .051f +
                .931f * (j + rnd(.243f) + .72f * sin(.237f * j + s) + .241f * cos(.804f * j)) / 55;
            V a = stalk(s, u), T = normalize(stalk(s, u + .001f) - a);
            V v = normalize(cross(T, V{0, 1, .3f}));
            for (float f : {1.f, -1.f}) {
                float sweep = .296f + rnd(.146f) + .19f * sin(11 * u + s);
                float ht = (.117f + .012f * s * f + rnd(.014f) + .008f * cos(.837f * j + f)) *
                           pow(sin(u * PI), .68f) * (1.28f - .42f * u);
                float curl = .31f * sin(j * .639f + 1.81f * f) + rnd(.143f);
                ht *= 1 - .38f * pow(R(), 52.f);
                v = normalize(v + V{0, .021f * cos(j * 2.51f + f), 0});
                tube(
                    body, COMB, 8, 5,
                    [&](float t) {
                        V p = a + ht * t *
                                      (v * f + T * (sweep + .26f * t) +
                                       V{0, .146f + (.39f + curl) * t, 0});
                        return Q{p.x, p.y, p.z, (.00483f - .00427f * t) * (1 - .36f * u)};
                    },
                    s, u);
                for (int m = 1; m <= 4; m++) {
                    float e = R() * .81f + .09f;
                    V p =
                        a + ht * e *
                                (v * f + T * (sweep + .26f * e) + V{0, .146f + (.39f + curl) * e, 0});
                    stick(body, COMB, p,
                          p + (.004f + R() * .009f) * (T + v * f * .37f + V{0, rnd(.74f), 0}), .00072,
                          .00011, s, u, 3);
                }
            }
        }
        for (int j = 0; j < 3; j++) {
            int frondID = 2 + j * 2;
            float leg = 2 * j + (s > 0 ? 1 : 2);
            float u0 = .365f - j * .023f + .017f * s * sin(j + 3.7f);
            float contactV = .194f * s + .051f * j;
            V toe = leaf(frondID, s, u0, contactV) + V{0, .013f, 0};
            V hip = {.147f * s, .527f, -.35f + .31f * j};
            V hock = V{s * (.538f + .102f * j), .55f - .051f * j + .024f * s, -.465f + .469f * j};
            V ankle = toe + V{-.125f * s, .091f, .073f};
            V foot = leaf(frondID, s, u0 + .067f, contactV - .104f) + V{0, .007f, 0};
            auto limb = [&](V a, V b, float r, float q, float f, float g) {
                tube(
                    body, CHITIN, 17, 10,
                    [&](float t) {
                        V p = mix2(a, b, t);
                        float rr =
                            mix2(r, q, t) * (.845f + .14f * cos(2 * PI * t) + .174f * sin(PI * t) +
                                             .058f * sin(42 * t) * ease(.45f, .96f, t) +
                                             .24f * pulse((t - .911f) * 21));
                        return Q{p.x, p.y, p.z, rr};
                    },
                    leg + 2, f);
                for (int k = 0; k < 133; k++) {
                    float t = R(), theta = R() * PI * 2;
                    V p = mix2(a, b, t), T = normalize(b - a), J = perpendicular(T),
                      N = J * cos(theta) + cross(T, J) * sin(theta);
                    hair(p + N * mix2(r, q, t) * .87f,
                         p + N * (mix2(r, q, t) + .003f + R() * .018f) +
                             normalize(b - a) * (.019f + R() * .038f),
                         N, .00084f + R() * .00076f, leg + 2, mix2(f, g, t), BRISTLE);
                }
            };
            limb(hip, hock, .05, .024, 0, .3);
            limb(hock, ankle, .021, .014, .3, .8);
            limb(ankle, toe, .018, .012, .8, .92);
            // Tarsomeres follow the actual curved blade. Two small terminal hooks
            // turn down into the epidermis on either side of its raised vein.
            legend[int(leg) - 1] = mix2(toe, foot, .5f);
            V prior = toe;
            for (int k = 1; k <= 5; k++) {
                float q = k * .2f;
                V point = leaf(frondID, s, u0 + .067f * q, contactV - .104f * q) +
                          V{0, .013f - .006f * q, 0};
                stick(body, CHITIN, prior, point, .011f - .004f * q, .009f - .003f * q, leg + 2,
                      .92f + .08f * q, 7);
                for (int b = 0; b < 14; b++) {
                    V p = mix2(prior, point, R());
                    V N = normalize(V{rnd(1), R(), rnd(1)});
                    hair(p, p + .012f * N + .014f * normalize(point - prior), N, .00096f, leg + 2,
                         .96f, BRISTLE);
                }
                prior = point;
            }
            for (float prong : {-1.f, 1.f}) {
                tube(
                    body, CHITIN, 11, 7,
                    [&](float u) {
                        V p = foot + u * V{.024f * s, .015f - .032f * u, .011f * prong};
                        return Q{p.x, p.y, p.z, .0063f - .0059f * u};
                    },
                    leg + 2, 1.f);
            }
            for (int k = 0; k < 9; k++) {
                float phi = k * 2.4f;
                V t = normalize(ankle - hock), n = perpendicular(t),
                  side = cos(phi) * n + sin(phi) * cross(t, n);
                V at = mix2(hock, ankle, .41f + .06f * k);
                stick(body, CHITIN, at + .012f * side, at + .05f * side + .068f * t, .0075, .0004f,
                      leg + 2, .65, 6);
            }
            auto joint = [&](V a, V b, V c, float rad, float section) {
                V in = normalize(b - a), out = normalize(c - b);
                V across = normalize(cross(in, out));
                for (float face : {-1.f, 1.f}) {
                    tube(
                        body, CHITIN, 10, 9,
                        [&](float t) {
                            V p = mix2(mix2(b - in * (1.96f * rad), b + .51f * rad * in, t),
                                       mix2(b - .73f * rad * out, b + 1.81f * rad * out, t), t);
                            p += across * face * rad * .418f + in * .225f * rad;
                            float r = rad * (.146f + .553f * pow(max(.00001f, sin(t * PI)), .56f));
                            return Q{p.x, p.y, p.z, r};
                        },
                        leg + 2, section);
                }
                for (int k = 0; k < 115; k++) {
                    V n = normalize(V{rnd(1), rnd(1), rnd(1)});
                    V p = b + n * rad * .744f;
                    hair(p, p + (n * (.44f + R() * .305f) + out * (.6f + R() * .68f)) * rad, n,
                         .0012f, leg + 2, section, BRISTLE);
                }
            };
            joint(hip, hock, ankle, .027f, .317f);
            joint(hock, ankle, toe, .015f, .794f);
        }
    }
}
void support(Mesh &m) {
    for (auto &v : m.v) {
        if (v.attr.z == WATER)
            continue;
        float shadow = 0;
        for (auto p : legend) {
            V q = v.pos - p;
            float d = length(q * V{.837f, 1.36f, 1.141f});
            shadow = max(shadow, .672f * pulse(d * 24.f) + .326f * pulse(d * 6.13f));
        }
        v.aux.x = shadow;
    }
}
// Branches enter and leave the path of the travelling lens. Each pair
// of leaves has a different bend, twist and attitude toward the sky.
void bough(V base, V end, float rad0, int order) {
    V D = end - base;
    V hook =
        normalize(cross(D, V{.12, 1, -.22})) * rnd(.1f) * length(D) + V{0, rnd(.116f) * length(D), 0};
    auto at = [=](float t) { return base + D * t + hook * sin(PI * t); };
    tube(
        back, MOULD, 13, 7,
        [=](float t) {
            V p = at(t);
            return Q{p.x, p.y, p.z, rad0 * (1 - .94f * t) * (.94f + .068f * cos(28 * t))};
        },
        .0);
    if (order > 0) {
        for (int j = 0; j < 6; j++) {
            float t = .18f + .13f * j + R() * .053f;
            V n =
                normalize(cross(normalize(D), V{rnd(.43), 1, rnd(.48)})) * (j % 2 == 0 ? 1.f : -1.f);
            V off = n * (.23f + R() * .2f) * length(D) + D * (.224f + R() * .15f) +
                    V{0, rnd(.24f) * length(D), 0};
            bough(at(t), at(t) + off, rad0 * .327f, order - 1);
        }
    } else {
        for (int i = 0; i < 9; i++) {
            float t = .124f + i * .095f + rnd(.033f);
            V A = at(t);
            float s = (i % 2 == 0 ? 1.f : -1.f);
            V T = normalize(D), n = normalize(cross(T, V{rnd(.62), 1, rnd(.65)})) * s;
            V v = normalize(n + T * (.37f + R() * .64f) + V{0, rnd(.68f), 0});
            V w = normalize(cross(v, V{.38f, 1, rnd(.62f)}));
            float l = length(D) * (.237f + .236f * R()), a = .05f + R() * .944f, b = rnd(.297f);
            float chord = .147f + R() * .154f, warp = rnd(.104f), scar = R();
            V normal = normalize(cross(w, v));
            auto leafPoint = [=](float u, float q) {
                float k = max(.0001f, sin(PI * u));
                float wavy = sin(55.1f * u + 13 * a + .71f * q);
                float split = .31f * pulse((u - scar) * 22.f) * ease(.1f, 1.f, q);
                float span = chord * (1.f + .12f * q + .061f * wavy - split) * pow(k, .684f + warp) *
                             (1.28f - .591f * u);
                float curl = sin(PI * u) * (.075f + .047f * a - .064f * abs(q)) - .132f * u * u +
                             q * b * u * .57f * k;
                return A + l * (v * u + w * (q * span + warp * k) +
                                normal * (curl + q * .026f * sin(9 * u + 7 * a) * k));
            };
            back.grid(
                11, 4,
                [=](float u, float h) {
                    float q = h * 2 - 1;
                    V p = leafPoint(u, q);
                    return Vertex{p, V{0, 1, 0}, Q{u, q, float(MOULD), a}, Q{0, 0, 0, 0}};
                },
                true);
        }
    }
}
void trees() {
    seed.seed(13843);
    bough(V{36, 33, -36}, V{12, 24, -32}, .525, 2);
    bough(V{-39, 8, -44}, V{-16, 14, -38}, .49, 2);
    bough(V{-35, 51, -69}, V{-15, 38, -64}, .613, 2);
    bough(V{48, 9, -68}, V{31, 24, -71}, .78, 2);
    bough(V{49, 63, -88}, V{32, 57, -91}, .704, 2);
    bough(V{59, 74, -132}, V{33, 66, -126}, .816, 2);
    bough(V{-47, 88, -139}, V{-13, 65, -123}, 1.176, 2);
    bough(V{-36, 18, -107}, V{-18, 39, -104}, .78, 2);
    bough(V{-41, 14, -17}, V{-27, 15, -5}, .39, 2);
    bough(V{-62, 63, -144}, V{-7, 66, -136}, .725, 2);
    bough(V{74, 82, -148}, V{37, 65, -141}, .841, 2);
    bough(V{48, 91, -169}, V{15, 89, -157}, .645, 2);
    bough(V{-47, 53, -174}, V{-4, 45, -167}, .889, 2);
    bough(V{-64, 33, -102}, V{-28, 32, -91}, .839, 2);
    bough(V{45, 28, -113}, V{30, 28, -118}, .584, 2);
    bough(V{-41, -8, -34}, V{-19, 9, -26}, .66, 2);
}
