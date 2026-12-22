// The backlit pane above the cabinet is part of the wall surface. Work in
// metres, before the camera's depth of field, so the water stays on the
// glass during a dolly and never overlays the name or the computer itself.
export const pane = `
  uniform float wet;
  vec3 paneSeed(vec2 cell) {
    vec3 p=fract(cell.xyx*vec3(.1031,.11369,.13787));
    p+=dot(p,p.yzx+19.19);
    return fract((p.xxy+p.yzz)*p.zyx);
  }
  // Each column drains at a different speed. The glass pins larger drops
  // briefly before they continue, leaving a fine wet trail behind them.
  float beads(vec2 p,float speed) {
    float lane=floor(p.x/.056);
    vec3 run=paneSeed(vec2(lane,11.));
    float t=seconds*speed*(.22+.83*run.x)+41.*run.y;
    vec2 cell=vec2(p.x/.056,p.y/.156+t-.14*sin(6.*t)-.024*sin(3.*t));
    vec3 r=paneSeed(floor(cell));
    vec2 d=fract(cell)-vec2(.22+.56*r.x,.21+.16*r.y);
    d.x+=.037*sin(57.*p.y+11.*run.z)+.016*sin(143.*p.y+18.*run.z);
    float trail=(1.-smoothstep(.009,.056,abs(d.x)))*smoothstep(.0,.05,d.y)
      *(1.-smoothstep(.06,.61,d.y))*r.z;
    d*=vec2(.056,.156)/(.002+.0048*r.z*r.z);
    d.y*=.72;
    float drop=1.-smoothstep(.62,1.18,length(d));
    return drop*(.15-d.y*2.05)+mix(-.51,.14,dusk)*trail;
  }
  float streaks(vec2 p) {
    vec2 cell=vec2(p.x*19.+p.y*3.6,p.y*3.4);
    vec3 r=paneSeed(vec2(floor(cell.x),26.));
    cell.y+=seconds*(.96+1.8*r.x);
    vec3 g=paneSeed(floor(cell));
    vec2 d=fract(cell)-vec2(.22+.56*r.z,.41);
    float line=(1.-smoothstep(.002,.038,abs(d.x)))*(1.-smoothstep(.0,.14,abs(d.y)));
    return line*g.z*g.z;
  }
  vec3 glazing(vec2 p,vec3 wall) {
    // A sandblasted pane diffuses the light and the distant promenade.
    float pane=1.-smoothstep(-.53,-.52,p.x);
    vec3 result=wall;
    if(pane>0. && wet>0.) {
      float haze=.48+.52*smoothstep(-.14,.54,p.y);
      vec3 glass=mix(wall*vec3(.73,.91,1.05)+vec3(.033,.046,.085),
                     wall*.71+vec3(.014,.027,.069)*haze,dusk);
      vec3 b=paneSeed(vec2(floor(p.x*11.),13.));
      vec2 q=vec2(fract(p.x*11.)-.5+.45*(b.x-.5),(p.y+.026-.094*b.y)*11.);
      float lamps=(1.-smoothstep(.04,.231,length(q)))*smoothstep(.31,.84,b.z);
      glass+=lamps*mix(vec3(.048,.104,.19),vec3(.36,.138,.044),b.x)*dusk;
      float water=beads(p,.37);
      if(shadowTaps>10) water+=.51*beads(p*1.74+.21,.105)+.25*streaks(p);
      // Drops over the hazy sky have a dark upper rim. In the evening,
      // the warm interior light catches the lower edge of the same drops.
      glass+=mix(vec3(.44,.47,.49)*water,
                 vec3(.098,.13,.21)*max(.0,water)+vec3(.018)*min(.0,water),dusk);
      result=mix(wall,glass,wet*pane);
    }
    float reveal=1.-smoothstep(.003,.018,abs(p.x+.515));
    return result*(1.-.48*reveal);
  }
`;
