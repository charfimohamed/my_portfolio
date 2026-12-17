import { Group } from '/vendor/three180/three.module.min.js';
import { createCampus } from '/scripts/room/campus.js';
import { createLyngby } from '/scripts/room/lyngby.js';

import { campusSign } from './campus-sign.js';
import { createFlight } from './flight.js';

export function createSchools() {
  const object = new Group();
  const campuses = [];
  const sign = campusSign();
  sign.object.position.set(-1.6, 0, -14.5);
  sign.object.rotation.y = 0.115;
  object.add(sign.object);
  let flight;
  function update(time, state, camera) {
    const trip = state.flight;
    sign.object.visible = !trip?.globe;
    if (trip?.globe) {
      if (!flight) {
        flight = createFlight();
        object.add(flight.object);
      }
      campuses.forEach((campus) => (campus.object.visible = false));
      flight.object.visible = true;
      const forward = trip.direction > 0;
      flight.update(forward ? trip.progress : 1 - trip.progress, camera, (trip.to === 1) === forward);
      return;
    }
    if (flight) flight.object.visible = false;
    const school = Number((trip ? state.travel : state.index) === 1);
    sign.setSchool(school);
    if (!campuses[school]) {
      campuses[school] = school ? createLyngby() : createCampus();
      object.add(campuses[school].object);
    }
    campuses.forEach((campus, i) => (campus.object.visible = i === school));
    campuses[school].update(time);
  }
  return { object, update };
}
