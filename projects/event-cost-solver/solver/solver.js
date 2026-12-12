/*
 * Event Cost Solver, first version.
 * Feasibility first, cost second. Runs in Node and in the browser, no dependencies.
 *
 * A plan is one venue + one hotel + one caterer. For each plan the solver sizes
 * transport (whole vehicles per transfer leg), hotel rooms, catering covers and staff,
 * checks every hard constraint, and ranks only the plans that pass.
 * Enumeration is exact for the option counts a producer compares (tens to low hundreds).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.EventSolver = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const STATUSES = ['confirmed', 'estimated', 'assumed'];

  // ---------- input validation ----------
  function validate(input) {
    const errors = [];
    const need = (cond, msg) => { if (!cond) errors.push(msg); };
    const num = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
    const list = (k) => Array.isArray(input[k]) && input[k].length > 0;

    need(input && typeof input === 'object', 'Input must be a JSON object.');
    if (errors.length) return errors;
    const e = input.event || {};
    need(Number.isInteger(e.attendees) && e.attendees > 0, 'event.attendees must be a positive whole number.');
    need(Number.isInteger(e.nights) && e.nights >= 0, 'event.nights must be a whole number (0 or more).');
    need(e.travelers === undefined || (Number.isInteger(e.travelers) && e.travelers >= 0),
      'event.travelers must be a whole number if given.');
    need(e.attendeesPerTraveler === undefined || (Number.isInteger(e.attendeesPerTraveler) && e.attendeesPerTraveler > 0),
      'event.attendeesPerTraveler must be a positive whole number if given.');
    need(e.travelers !== undefined || e.attendeesPerTraveler !== undefined, 'Give event.travelers or event.attendeesPerTraveler.');
    need(e.guestsPerRoom === undefined || (Number.isInteger(e.guestsPerRoom) && e.guestsPerRoom > 0),
      'event.guestsPerRoom must be a positive whole number if given.');
    need(e.budget === undefined || num(e.budget), 'event.budget must be a number if given.');
    need(e.services === undefined || (Number.isInteger(e.services) && e.services >= 0), 'event.services must be a whole number.');

    need(list('venues'), 'At least one venue is required.');
    need(list('hotels'), 'At least one hotel is required.');
    need(list('caterers'), 'At least one caterer is required.');
    need(input.staffing && Array.isArray(input.staffing.roles), 'staffing.roles is required (may be an empty list).');

    const ids = new Set();
    const checkIds = (k) => (input[k] || []).forEach((o, i) => {
      need(typeof o.id === 'string' && o.id, k + '[' + i + '].id is required.');
      need(!ids.has(o.id), 'Duplicate id "' + o.id + '".');
      ids.add(o.id);
      need(o.status === undefined || STATUSES.includes(o.status),
        k + '[' + i + '].status must be one of ' + STATUSES.join(', ') + '.');
    });
    ['venues', 'hotels', 'caterers'].forEach(checkIds);

    (input.venues || []).forEach((v, i) => {
      const p = 'venues[' + i + ']';
      need(num(v.hireFee), p + '.hireFee must be a number.');
      need(Number.isInteger(v.hallCapacity), p + '.hallCapacity must be a whole number.');
      need(Array.isArray(v.transfer && v.transfer.vehicles), p + '.transfer.vehicles is required.');
      need(Number.isInteger(v.transfer && v.transfer.legs), p + '.transfer.legs must be a whole number.');
      ((v.transfer && v.transfer.vehicles) || []).forEach((veh, j) => {
        need(Number.isInteger(veh.seats) && veh.seats > 0, p + '.transfer.vehicles[' + j + '].seats must be positive.');
        need(num(veh.costPerTrip), p + '.transfer.vehicles[' + j + '].costPerTrip must be a number.');
        need(Number.isInteger(veh.available) && veh.available >= 0, p + '.transfer.vehicles[' + j + '].available must be a whole number.');
      });
      need(v.hotels === undefined || Array.isArray(v.hotels), p + '.hotels must be a list of hotel ids.');
      (v.hotels || []).forEach((h) => need((input.hotels || []).some((x) => x.id === h), p + ' lists unknown hotel "' + h + '".'));
      need(v.caterers === undefined || Array.isArray(v.caterers), p + '.caterers must be a list of caterer ids.');
      (v.caterers || []).forEach((c) => need((input.caterers || []).some((x) => x.id === c), p + ' lists unknown caterer "' + c + '".'));
    });
    (input.hotels || []).forEach((h, i) => {
      need(num(h.nightlyRate), 'hotels[' + i + '].nightlyRate must be a number.');
      need(Number.isInteger(h.roomsAvailable), 'hotels[' + i + '].roomsAvailable must be a whole number.');
    });
    (input.caterers || []).forEach((c, i) => {
      need(num(c.perCover), 'caterers[' + i + '].perCover must be a number.');
      need(c.maxCovers === undefined || Number.isInteger(c.maxCovers), 'caterers[' + i + '].maxCovers must be a whole number.');
    });
    ((input.staffing && input.staffing.roles) || []).forEach((r, i) => {
      need(typeof r.role === 'string', 'staffing.roles[' + i + '].role is required.');
      need(Number.isInteger(r.attendeesPerStaff) && r.attendeesPerStaff > 0, 'staffing.roles[' + i + '].attendeesPerStaff must be positive.');
      need(num(r.costPerStaff), 'staffing.roles[' + i + '].costPerStaff must be a number.');
    });
    return errors;
  }

  // ---------- transport: cheapest whole-vehicle mix for one leg ----------
  // Exact search over vehicle counts. Vehicle types per venue are few, so this stays small.
  function cheapestFleet(passengers, vehicles) {
    let best = null;
    const counts = new Array(vehicles.length).fill(0);
    (function walk(i, seats, cost) {
      if (best && cost >= best.cost && seats >= passengers) return;
      if (i === vehicles.length) {
        if (seats >= passengers && (!best || cost < best.cost || (cost === best.cost && seats > best.seats)))
          best = { cost, seats, counts: counts.slice() };
        return;
      }
      const v = vehicles[i];
      const cap = Math.min(v.available, Math.ceil(Math.max(0, passengers - seats) / v.seats));
      for (let k = 0; k <= cap; k++) {
        counts[i] = k;
        walk(i + 1, seats + k * v.seats, cost + k * v.costPerTrip);
      }
      counts[i] = 0;
    })(0, 0, 0);
    return best; // null when the available fleet cannot carry everyone
  }

  // ---------- evaluate one plan ----------
  function evaluate(input, venue, hotel, caterer) {
    const e = input.event;
    const n = e.attendees;
    const travelers = e.travelers !== undefined ? e.travelers : Math.ceil(n / e.attendeesPerTraveler);
    const perRoom = e.guestsPerRoom || 1;
    const rooms = Math.ceil(travelers / perRoom);
    const services = e.services === undefined ? 1 : e.services;
    const dietary = e.dietary || {};

    const checks = [];
    const check = (name, used, limit, unit) => {
      const slack = limit - used;
      checks.push({ name, used, limit, unit, slack, status: slack < 0 ? 'short' : slack === 0 ? 'binding' : 'slack' });
    };

    // Hall
    check('Hall seats', n, venue.hallCapacity, 'seats');
    // Hotel
    check('Hotel rooms per night', rooms, hotel.roomsAvailable, 'rooms');
    // Transport: every leg carries every traveler, whole vehicles only
    const vehicles = venue.transfer.vehicles;
    const fleetSeats = vehicles.reduce((s, v) => s + v.seats * v.available, 0);
    check('Transfer seats per departure', travelers, fleetSeats, 'seats');
    const fleet = travelers > 0 && venue.transfer.legs > 0 ? cheapestFleet(travelers, vehicles) : { cost: 0, seats: 0, counts: vehicles.map(() => 0) };
    // Catering
    if (caterer.maxCovers !== undefined) check('Catering covers per service', n, caterer.maxCovers, 'covers');
    Object.keys(dietary).forEach((need) => {
      const supported = (caterer.dietary && caterer.dietary[need]) || 0;
      check('Dietary: ' + need, dietary[need], supported, 'meals per service');
    });
    // Accessibility
    if (e.accessibleRooms !== undefined)
      check('Accessible hotel rooms', e.accessibleRooms, hotel.accessibleRooms || 0, 'rooms');
    if (e.wheelchairSpaces !== undefined)
      check('Wheelchair spaces in hall', e.wheelchairSpaces, venue.wheelchairSpaces || 0, 'spaces');

    // Rule checks (pass or fail, no quantity)
    const rules = [];
    if (venue.hotels && !venue.hotels.includes(hotel.id))
      rules.push('Hotel ' + hotel.name + ' is not on the transfer route for ' + venue.name + '.');
    if (venue.caterers && !venue.caterers.includes(caterer.id))
      rules.push(venue.name + ' does not allow caterer ' + caterer.name + '.');
    if (venue.available === false) rules.push(venue.name + ' is not available on the event dates.');
    if (hotel.available === false) rules.push(hotel.name + ' is not available on the event dates.');
    if (caterer.available === false) rules.push(caterer.name + ' is not available on the event dates.');
    if (e.setupHoursNeeded !== undefined && venue.setupHours !== undefined && venue.setupHours < e.setupHoursNeeded)
      rules.push(venue.name + ' allows ' + venue.setupHours + ' setup hours, ' + e.setupHoursNeeded + ' needed.');

    // Costs
    const staffLines = input.staffing.roles.map((r) => {
      const count = Math.max(r.minimum || 0, Math.ceil(n / r.attendeesPerStaff));
      return { role: r.role, count, cost: count * r.costPerStaff };
    });
    const cateringRaw = n * services * caterer.perCover;
    const cost = {
      venue: venue.hireFee,
      transport: fleet ? fleet.cost * venue.transfer.legs : null,
      hotel: rooms * e.nights * hotel.nightlyRate,
      catering: Math.max(cateringRaw, caterer.minimumSpend || 0),
      staffing: staffLines.reduce((s, l) => s + l.cost, 0) + (venue.staffTravelSurcharge || 0)
    };
    const total = cost.transport === null ? null : Object.values(cost).reduce((a, b) => a + b, 0);

    const failures = checks.filter((c) => c.status === 'short')
      .map((c) => c.name + ': ' + c.used + ' needed, ' + c.limit + ' available (' + (-c.slack) + ' short).')
      .concat(rules);
    if (total !== null && e.budget !== undefined && total > e.budget)
      failures.push('Budget: total ' + total + ' exceeds limit ' + e.budget + ' by ' + (total - e.budget) + '.');

    const unconfirmed = [venue, hotel, caterer].filter((o) => o.status !== 'confirmed')
      .map((o) => o.name + ' (' + (o.status || 'assumed') + ')');

    return {
      id: venue.id + '+' + hotel.id + '+' + caterer.id,
      name: venue.name + ' · ' + hotel.name + ' · ' + caterer.name,
      venue: venue.id, hotel: hotel.id, caterer: caterer.id,
      feasible: failures.length === 0,
      failures, checks,
      binding: checks.filter((c) => c.status === 'binding').map((c) => c.name),
      quantities: {
        attendees: n, travelers, rooms, roomNights: rooms * e.nights,
        vehiclesPerLeg: fleet ? vehicles.map((v, i) => ({ type: v.type || 'vehicle ' + (i + 1), count: fleet.counts[i] })).filter((x) => x.count > 0) : [],
        legs: venue.transfer.legs, covers: n * services, staff: staffLines,
        cateringMinimumApplied: (caterer.minimumSpend || 0) > cateringRaw
      },
      cost, total,
      costPerAttendee: total === null ? null : Math.round(total / n * 100) / 100,
      unconfirmed
    };
  }

  // ---------- solve ----------
  function solve(input) {
    const errors = validate(input);
    if (errors.length) return { ok: false, errors };
    const plans = [];
    input.venues.forEach((v) => input.hotels.forEach((h) => input.caterers.forEach((c) => {
      // Combinations a venue does not support (hotel off its transfer route, caterer not allowed)
      // are hard rule failures. They are counted, not listed, to keep the rejected list readable.
      const p = evaluate(input, v, h, c);
      p.excludedByPairing = Boolean((v.hotels && !v.hotels.includes(h.id)) || (v.caterers && !v.caterers.includes(c.id)));
      plans.push(p);
    })));
    const feasible = plans.filter((p) => p.feasible).sort((a, b) => a.total - b.total || a.id.localeCompare(b.id));
    const rejected = plans.filter((p) => !p.feasible && !p.excludedByPairing);
    const best = feasible[0] || null;
    const baseline = input.baseline ? plans.find((p) => p.id === input.baseline) : null;
    return {
      ok: true,
      best,
      nextBest: feasible[1] || null,
      feasible,
      rejected,
      excludedCount: plans.filter((p) => p.excludedByPairing).length,
      baseline: baseline ? { id: baseline.id, total: baseline.total, feasible: baseline.feasible } : null,
      savingsVsBaseline: best && baseline && baseline.total !== null ? baseline.total - best.total : null,
      budgetRemaining: best && input.event.budget !== undefined ? input.event.budget - best.total : null,
      noFeasiblePlan: best ? null : smallestFixes(rejected)
    };
  }

  // When nothing passes: per plan, the shortages to close, fewest first.
  function smallestFixes(rejected) {
    return rejected.map((p) => ({ plan: p.name, fixes: p.failures }))
      .sort((a, b) => a.fixes.length - b.fixes.length).slice(0, 3);
  }

  // ---------- scenarios ----------
  // Each scenario is a list of overrides applied to a copy of the input, then re-solved.
  function applyScenario(input, scenario) {
    const copy = JSON.parse(JSON.stringify(input));
    const ch = scenario.changes || {};
    if (ch.attendees !== undefined) copy.event.attendees = ch.attendees;
    if (ch.travelers !== undefined) copy.event.travelers = ch.travelers;
    if (ch.cateringRateMultiplier !== undefined)
      copy.caterers.forEach((c) => { c.perCover = Math.round(c.perCover * ch.cateringRateMultiplier * 100) / 100; });
    if (ch.hotelRoomsReduction !== undefined)
      copy.hotels.forEach((h) => { h.roomsAvailable = Math.max(0, h.roomsAvailable - ch.hotelRoomsReduction); });
    if (ch.removeVehicle !== undefined)
      copy.venues.forEach((v) => v.transfer.vehicles.forEach((veh) => { if (veh.available > 0 && veh.type === ch.removeVehicle) veh.available -= 1; }));
    if (ch.setupHoursNeeded !== undefined) copy.event.setupHoursNeeded = ch.setupHoursNeeded;
    return copy;
  }

  function runScenarios(input) {
    const list = [{ name: 'Base case', changes: {} }].concat(input.scenarios || []);
    return list.map((s) => {
      const r = solve(applyScenario(input, s));
      const basePlanId = input.baseline;
      const basePlan = r.ok ? r.feasible.concat(r.rejected).find((p) => p.id === basePlanId) : null;
      return {
        scenario: s.name,
        best: r.ok && r.best ? { name: r.best.name, total: r.best.total } : null,
        feasibleCount: r.ok ? r.feasible.length : 0,
        baselineStillFeasible: basePlan ? basePlan.feasible : null,
        baselineFailures: basePlan ? basePlan.failures : null,
        errors: r.ok ? null : r.errors
      };
    });
  }

  return { validate, solve, runScenarios, applyScenario, cheapestFleet };
});
