out Vary surf;
void main(){
    Node a=Node(position,normal,attributeSet,extra);
    vec3 p = world(a), n = a.n;
    float id = floor(a.attr.z);
    if (id == WATER) {
        vec2 x = a.attr.xy;
        vec3 dy = pendulum(x + vec2(.0003, 0.), a.attr.w, u.size.z) -
                    pendulum(x - vec2(.0003, 0.), a.attr.w, u.size.z);
        n = normalize(cross(dy, vec3(-sin(2. * PI * x.y), 0., cos(2. * PI * x.y))) + 1.e-12);
    }
    if (id <= HIND && a.aux.x < .001) {
        float s = a.attr.w;
        vec3 tangent = normalize(cross(a.n, vec3(.1, .15, .946)));
        vec3 across = cross(tangent, a.n);
        vec3 z = fold(a.pos, u.size.z, s, float(id == HIND));
        vec3 x = fold(a.pos + tangent * .003, u.size.z, s, float(id == HIND)) - z;
        vec3 y = fold(a.pos + across * .003, u.size.z, s, float(id == HIND)) - z;
        n = normalize(cross(y, x) + 1.e-17);
    }
    if (id <= COMB || id == BRISTLE || id == BROW) {
        float t = u.size.z;
        vec3 r = angles(t);
        if (a.attr.w == 1. && id > HIND)
            n = pitch(turn(n, -headturn(t)), look(t));
        n = turn(roll(pitch(n, r.x), r.z), r.y);
    }
    gl_Position=projectPos(p);
    surf=Vary(p,n,a.pos,a.attr,a.aux.x);
}
