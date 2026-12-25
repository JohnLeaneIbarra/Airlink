/**
 * Cessna 172 Skyhawk Parts Identification Dataset
 * Organized into 3 core AMT categories: Airframe, Powerplant, and Landing Gear.
 */

export const CESSNA_DATA = [
  {
    "id": "airframe",
    "title": "Airframe",
    "ata": "ATA 52 / 53 / 55 / 57",
    "subtitle": "Fuselage, high wing, control surfaces, empennage, cabin, instruments, lighting, and pitot-static system.",
    "icon": "fuselage",
    "parts": [
      {
        "id": "af-firewall",
        "name": "Stainless Steel Firewall",
        "meshId": "fuselage_firewall",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0,
          0.48,
          0.78
        ],
        "preset": "engine",
        "function": "Separates the engine compartment from the cabin to prevent fire spread.",
        "inspectionNote": "Inspect for cracks, loose grommets, and damaged sealant around pass-throughs."
      },
      {
        "id": "af-cabin-frame",
        "name": "Semi-Monocoque Cabin Section",
        "meshId": "fuselage_cabin",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.07,
          0.48,
          0.6
        ],
        "preset": "side",
        "function": "Carries flight, landing, and cabin loads through skin, bulkheads, and stringers.",
        "inspectionNote": "Check rivet lines for smoking rivets, skin buckling, and lap-joint corrosion."
      },
      {
        "id": "af-tailcone",
        "name": "Tailcone Bulkheads & Stringers",
        "meshId": "fuselage_tailcone",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.03,
          0.46,
          0.3
        ],
        "preset": "side",
        "function": "Connects the aft cabin to the empennage and routes control cables.",
        "inspectionNote": "Inspect interior during annual for corrosion, cable chafing, and pulley wear."
      },
      {
        "id": "af-baggage-door",
        "name": "Baggage Compartment Door",
        "meshId": "fuselage_baggage_door",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.06,
          0.46,
          0.44
        ],
        "preset": "side",
        "function": "Provides external access to the rear baggage area.",
        "inspectionNote": "Confirm latch security, hinge pins, and weather-strip integrity."
      },
      {
        "id": "wg-leading-edge",
        "name": "Wing Leading Edge Skin",
        "meshId": "wing_leading_edge",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.28,
          0.69,
          0.67
        ],
        "preset": "top",
        "function": "Forms the forward airfoil profile that splits airflow cleanly.",
        "inspectionNote": "Check for dents, hail damage, and clean surface free of ice or bugs."
      },
      {
        "id": "wg-strut",
        "name": "Wing Lift Strut",
        "meshId": "wing_strut_left",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.14,
          0.49,
          0.64
        ],
        "preset": "front",
        "function": "Transfers aerodynamic lift loads from the high wing to the lower fuselage.",
        "inspectionNote": "Check fairings, bolt security, and for denting or corrosion near attach fittings."
      },
      {
        "id": "wg-aileron",
        "name": "Aileron (Roll Control)",
        "meshId": "wing_aileron_left",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.36,
          0.7,
          0.56
        ],
        "preset": "top",
        "function": "Provides roll control about the longitudinal axis via differential deflection.",
        "inspectionNote": "Verify free and correct movement, hinge play, and cable tension."
      },
      {
        "id": "wg-flap",
        "name": "Fowler / Slotted Wing Flap",
        "meshId": "wing_flap_left",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.16,
          0.68,
          0.55
        ],
        "preset": "top",
        "function": "Increases lift and drag for slower, steeper approaches and shorter landings.",
        "inspectionNote": "Inspect flap tracks, rollers, actuator rod, and symmetrical extension."
      },
      {
        "id": "em-vstab",
        "name": "Vertical Stabilizer (Fin)",
        "meshId": "tail_vertical_stab",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0,
          0.8,
          0.14
        ],
        "preset": "side",
        "function": "Provides directional (weathercock) stability about the vertical axis.",
        "inspectionNote": "Check attach bolts, composite tip cap, and skin integrity."
      },
      {
        "id": "em-rudder",
        "name": "Rudder Assembly",
        "meshId": "tail_rudder",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0,
          0.72,
          0.05
        ],
        "preset": "side",
        "function": "Controls yaw movement about the vertical axis via cockpit rudder pedals.",
        "inspectionNote": "Check hinge security, control stops, and lower tail tie-down clearance."
      },
      {
        "id": "em-hstab",
        "name": "Horizontal Stabilizer",
        "meshId": "tail_horizontal_stab",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0.11,
          0.48,
          0.12
        ],
        "preset": "top",
        "function": "Provides longitudinal (pitch) stability during flight.",
        "inspectionNote": "Verify structural tightness and inspect for skin cracks or loose rivets."
      },
      {
        "id": "em-elevator",
        "name": "Elevator & Trim Tab",
        "meshId": "tail_elevator",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.11,
          0.48,
          0.05
        ],
        "preset": "side",
        "function": "Controls pitch attitude and relieves control wheel forces via the trim tab.",
        "inspectionNote": "Inspect trim tab actuator free-play and verify trim direction matches cockpit wheel."
      },
      {
        "id": "in-asi",
        "name": "Airspeed Indicator (ASI)",
        "meshId": "inst_airspeed",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.03,
          0.57,
          0.68
        ],
        "preset": "cockpit",
        "function": "Displays indicated airspeed using differential pitot ram and static pressures.",
        "inspectionNote": "Check needle rests at zero on ground and colored arcs match POH limits."
      },
      {
        "id": "in-attitude",
        "name": "Attitude Indicator",
        "meshId": "inst_attitude",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0,
          0.58,
          0.68
        ],
        "preset": "cockpit",
        "function": "Shows aircraft pitch and bank attitude relative to the horizon.",
        "inspectionNote": "Verify rapid erection after startup and check vacuum/AHRS status flags."
      },
      {
        "id": "in-altimeter",
        "name": "Sensitive Altimeter",
        "meshId": "inst_altimeter",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0.03,
          0.57,
          0.68
        ],
        "preset": "cockpit",
        "function": "Measures altitude above mean sea level using static air pressure.",
        "inspectionNote": "Set local altimeter and verify reading is within 75 ft of field elevation."
      },
      {
        "id": "in-transponder",
        "name": "COM / NAV & Transponder",
        "meshId": "inst_avionics_stack",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0,
          0.52,
          0.66
        ],
        "preset": "cockpit",
        "function": "Provides VHF radio communication, navigation tuning, and ATC identification.",
        "inspectionNote": "Verify clear audio, active frequencies, and valid transponder inspection log."
      },
      {
        "id": "cb-windshield",
        "name": "One-Piece Acrylic Windshield",
        "meshId": "cabin_windshield",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0,
          0.63,
          0.72
        ],
        "preset": "iso",
        "function": "Provides forward aerodynamic enclosure and unobstructed pilot visibility.",
        "inspectionNote": "Clean only with approved aviation plastic cleaner; inspect for crazing or cracks."
      },
      {
        "id": "cb-entry-door",
        "name": "Pilot & Passenger Entry Doors",
        "meshId": "cabin_door_left",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.075,
          0.5,
          0.62
        ],
        "preset": "side",
        "function": "Permit crew/passenger entry and serve as emergency egress paths.",
        "inspectionNote": "Test latch engagement, door hinges, and window open-stop latches."
      },
      {
        "id": "cb-seat-rails",
        "name": "Crew Seats & Locking Rails",
        "meshId": "cabin_seat_rails",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0,
          0.4,
          0.6
        ],
        "preset": "cockpit",
        "function": "Allow fore-aft seating adjustment and secure seats under high G loads.",
        "inspectionNote": "Check locking holes for elongation, cracks, and secondary seat stop function."
      },
      {
        "id": "cb-seatbelts",
        "name": "Lap & Shoulder Harnesses",
        "meshId": "cabin_seatbelts",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0.04,
          0.5,
          0.56
        ],
        "preset": "cockpit",
        "function": "Restrain occupants during turbulence and emergency deceleration.",
        "inspectionNote": "Inspect webbing for fraying, buckle latching, and inertia reel lock-up."
      },
      {
        "id": "lt-pitot",
        "name": "Heated Pitot Tube",
        "meshId": "pitot_tube",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.24,
          0.62,
          0.64
        ],
        "preset": "front",
        "function": "Captures total ram air pressure under the left wing for the airspeed indicator.",
        "inspectionNote": "Remove cover, check for insects/blockage, and test pitot heat briefly if equipped."
      },
      {
        "id": "lt-static-port",
        "name": "Static Air Port",
        "meshId": "static_port",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.06,
          0.5,
          0.74
        ],
        "preset": "side",
        "function": "Senses undisturbed ambient atmospheric pressure on the left fuselage side.",
        "inspectionNote": "Verify port opening is clean, dry, and free of wax, polish, or tape."
      },
      {
        "id": "lt-nav-strobe",
        "name": "Wingtip Nav & Strobe Lights",
        "meshId": "light_nav_strobe",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0.49,
          0.71,
          0.62
        ],
        "preset": "front",
        "function": "Red (left), green (right), and white strobe lights indicate orientation and position.",
        "inspectionNote": "Confirm lens clarity, flash operation, and proper wingtip color placement."
      },
      {
        "id": "lt-landing",
        "name": "Landing & Taxi Lights",
        "meshId": "light_landing_taxi",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.26,
          0.68,
          0.68
        ],
        "preset": "front",
        "function": "High-intensity lamps illuminate the runway and increase aircraft visibility.",
        "inspectionNote": "Verify lamp illumination, clear lens cover, and secure mounting bezel."
      }
    ]
  },
  {
    "id": "powerplant",
    "title": "Powerplant",
    "ata": "ATA 61 / 71 / 72 / 73 / 74",
    "subtitle": "Cowling, propeller & spinner, fuel, electrical, and full H-O-4 engine internals breakdown.",
    "icon": "engine",
    "parts": [
      {
        "id": "pp-cowling",
        "name": "Engine Cowling & Air Intake",
        "meshId": "engine_cowling",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0,
          0.44,
          0.9
        ],
        "preset": "engine",
        "function": "Streamlines the nose and channels cooling and induction air to the engine.",
        "inspectionNote": "Verify cowling fasteners, air inlet free of debris, and induction filter condition."
      },
      {
        "id": "pp-cylinders",
        "name": "Engine Cylinders & Baffling",
        "meshId": "engine_cylinders",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.04,
          0.46,
          0.85
        ],
        "preset": "engine",
        "function": "House pistons, valves, and spark plugs; baffling directs cooling airflow over fins.",
        "inspectionNote": "Check for compression leaks, cracked fins, oil seepage, and torn baffle seals."
      },
      {
        "id": "pp-oil-cooler",
        "name": "Oil Cooler & Dipstick Access",
        "meshId": "engine_oil_cooler",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0.04,
          0.45,
          0.83
        ],
        "preset": "engine",
        "function": "Dissipates heat from engine lubricating oil to maintain safe operating temp.",
        "inspectionNote": "Check oil quantity, cooler fins for obstructions, and oil hose security."
      },
      {
        "id": "pp-exhaust",
        "name": "Exhaust Manifold & Muffler",
        "meshId": "engine_exhaust",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0,
          0.34,
          0.86
        ],
        "preset": "engine",
        "function": "Routes combustion gases out and supplies cabin/defrost heat via a shroud.",
        "inspectionNote": "Inspect carefully for cracks and gray soot streaks indicating CO leak hazard."
      },
      {
        "id": "pr-spinner",
        "name": "Propeller Spinner Cone",
        "meshId": "prop_spinner",
        "nodeName": "Propeller-1",
        "pos3d": [
          0,
          0.47,
          0.99
        ],
        "preset": "front",
        "function": "Reduces aerodynamic drag over the propeller hub and improves cooling air entry.",
        "inspectionNote": "Check for cracks around screw holes, missing fasteners, and bulkhead security."
      },
      {
        "id": "pr-blades",
        "name": "Aluminum Propeller Blades",
        "meshId": "prop_blades",
        "nodeName": "Propeller-1",
        "pos3d": [
          0,
          0.72,
          0.97
        ],
        "preset": "front",
        "function": "Converts engine torque into forward aerodynamic thrust.",
        "inspectionNote": "Run fingers along leading edges for nicks, gouges, cracks, or corrosion."
      },
      {
        "id": "pr-hub",
        "name": "Propeller Hub & Flange Bolts",
        "meshId": "prop_hub",
        "nodeName": "Propeller-1",
        "pos3d": [
          0,
          0.47,
          0.95
        ],
        "preset": "engine",
        "function": "Secures the propeller assembly directly to the engine crankshaft flange.",
        "inspectionNote": "Verify safety wire integrity and check for oil streaks near the front seal."
      },
      {
        "id": "pr-alternator-belt",
        "name": "Alternator Drive Belt",
        "meshId": "prop_alt_belt",
        "nodeName": "Propeller-1",
        "pos3d": [
          0.02,
          0.4,
          0.92
        ],
        "preset": "engine",
        "function": "Transfers rotational energy from the front ring gear to the engine alternator.",
        "inspectionNote": "Inspect belt tension, glazing, fraying, and cracking."
      },
      {
        "id": "fl-wing-tank",
        "name": "Integral Wing Fuel Tanks",
        "meshId": "fuel_wing_tank",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0.22,
          0.71,
          0.62
        ],
        "preset": "top",
        "function": "Store 100LL Avgas inside the sealed inboard sections of both wings.",
        "inspectionNote": "Check fuel quantity, grade color (blue for 100LL), and cap gasket sealing."
      },
      {
        "id": "fl-vent",
        "name": "Fuel Tank Vent Tube",
        "meshId": "fuel_vent",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.2,
          0.63,
          0.62
        ],
        "preset": "front",
        "function": "Prevents vacuum lock by equalizing tank pressure with outside ambient air.",
        "inspectionNote": "Ensure vent tube beneath left wing is unobstructed by bugs or debris."
      },
      {
        "id": "fl-sump-drain",
        "name": "Fuel Sump Quick Drains",
        "meshId": "fuel_sump_drain",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.14,
          0.63,
          0.6
        ],
        "preset": "side",
        "function": "Allow sampling fuel at the lowest points to check for water and sediment.",
        "inspectionNote": "Sump each tank and the gascolator; confirm drains reseat without dripping."
      },
      {
        "id": "fl-selector",
        "name": "Fuel Selector Valve",
        "meshId": "fuel_selector_valve",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0,
          0.37,
          0.66
        ],
        "preset": "cockpit",
        "function": "Selects Left, Right, or Both tanks (and Shutoff) to feed the engine.",
        "inspectionNote": "Confirm positive detents in each position and clear placard readability."
      },
      {
        "id": "el-battery",
        "name": "24V Main Aircraft Battery",
        "meshId": "elec_battery",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0.04,
          0.5,
          0.79
        ],
        "preset": "engine",
        "function": "Supplies DC power for engine starting and backup power during alternator loss.",
        "inspectionNote": "Check terminal tightness, electrolyte/charge state, and case ventilation."
      },
      {
        "id": "el-alternator",
        "name": "60-Amp Engine Alternator",
        "meshId": "elec_alternator",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.04,
          0.42,
          0.89
        ],
        "preset": "engine",
        "function": "Generates regulated 28V DC electrical power during flight and charges the battery.",
        "inspectionNote": "Inspect mounting brackets, cooling fan, wiring lugs, and belt alignment."
      },
      {
        "id": "el-circuit-breakers",
        "name": "Circuit Breaker Panel",
        "meshId": "elec_cb_panel",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.03,
          0.5,
          0.68
        ],
        "preset": "cockpit",
        "function": "Protects individual electrical buses and avionics circuits from overloads.",
        "inspectionNote": "Confirm all breakers are flush (not popped) and clearly labeled."
      },
      {
        "id": "el-master-switch",
        "name": "Master & Avionics Switches",
        "meshId": "elec_master_switch",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0,
          0.53,
          0.69
        ],
        "preset": "cockpit",
        "function": "Controls battery/alternator connection to the main and avionics buses.",
        "inspectionNote": "Verify positive switch action and proper annunciator illumination."
      },
      {
        "id": "ei-crankshaft",
        "name": "Crankshaft",
        "meshId": "eng_crankshaft",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0,
          0.47,
          0.87
        ],
        "preset": "engine",
        "function": "Converts reciprocating piston force into rotary torque that directly drives the propeller.",
        "inspectionNote": "Check main/rod journals for scoring, flange runout after prop strike, and oil passages."
      },
      {
        "id": "ei-camshaft",
        "name": "Camshaft",
        "meshId": "eng_camshaft",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0,
          0.51,
          0.86
        ],
        "preset": "engine",
        "function": "Rotates at half crankshaft speed to open and close intake and exhaust valves in exact timing.",
        "inspectionNote": "Inspect cam lobes and hydraulic lifters for spalling, pitting, or abnormal wear."
      },
      {
        "id": "ei-cylinder",
        "name": "Finned Cylinders (x4)",
        "meshId": "eng_cylinder",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.055,
          0.47,
          0.86
        ],
        "preset": "engine",
        "function": "Opposed air-cooled combustion chambers; aluminum fins dissipate excess engine heat.",
        "inspectionNote": "Perform differential compression test and check barrels for cracks, scoring, or broken fins."
      },
      {
        "id": "ei-piston-head",
        "name": "Piston Head & Rings",
        "meshId": "eng_piston_head",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0.045,
          0.47,
          0.84
        ],
        "preset": "engine",
        "function": "Reciprocates inside the cylinder bore to compress the fuel-air charge and transmit combustion pressure.",
        "inspectionNote": "Inspect crown for detonation pitting, skirt wear, and ring gap/tension."
      },
      {
        "id": "ei-piston-pin",
        "name": "Piston Pin & Connecting Rod",
        "meshId": "eng_piston_rod",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0.025,
          0.47,
          0.87
        ],
        "preset": "engine",
        "function": "Joins the piston head to the crankshaft throw via the wrist pin (piston pin) and forged rod.",
        "inspectionNote": "Check rod bushing play, bolt torque, and straightness during overhaul."
      },
      {
        "id": "ei-valves",
        "name": "Intake & Exhaust Valves",
        "meshId": "eng_valve",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.065,
          0.49,
          0.84
        ],
        "preset": "engine",
        "function": "Control fresh fuel-air entry and spent combustion gas exit from each cylinder head.",
        "inspectionNote": "Check valve guide wear, stem deposits, and borescope exhaust valve symmetry."
      },
      {
        "id": "ei-pushrods",
        "name": "Push Rods & Shroud Tubes",
        "meshId": "eng_push_rods",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.048,
          0.5,
          0.88
        ],
        "preset": "engine",
        "function": "Transmit lifting motion from the camshaft lifters up to the rocker arms.",
        "inspectionNote": "Inspect push rod ends for wear and shroud tube O-rings for oil weeping."
      },
      {
        "id": "ei-rocker-arm",
        "name": "Rocker Arm & Valve Spring",
        "meshId": "eng_rocker_arm",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0.062,
          0.5,
          0.86
        ],
        "preset": "engine",
        "function": "Pivots on a shaft to press the valve open; helical springs return and seal the valve closed.",
        "inspectionNote": "Check rocker arm shaft bushings, spring free-length, and dry-tappet clearance."
      },
      {
        "id": "ei-magneto",
        "name": "Magneto Assembly",
        "meshId": "eng_magneto",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.032,
          0.49,
          0.79
        ],
        "preset": "engine",
        "function": "Self-contained engine-driven ignition generator supplying high-voltage spark independent of battery.",
        "inspectionNote": "Verify magneto-to-engine timing (500-hr inspection), points wear, and impulse coupling."
      },
      {
        "id": "ei-ignition-cables",
        "name": "Magneto Ignition Cables",
        "meshId": "eng_cable_magneto",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0.032,
          0.5,
          0.8
        ],
        "preset": "engine",
        "function": "Shielded high-tension leads routing spark energy from the dual magnetos to all 8 spark plugs.",
        "inspectionNote": "Inspect braided shielding for chafing, heat hardening, and secure connector nuts."
      },
      {
        "id": "ei-fuel-pump",
        "name": "Engine-Driven Fuel Pump",
        "meshId": "eng_fuel_pump",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.025,
          0.41,
          0.8
        ],
        "preset": "engine",
        "function": "Maintains consistent fuel pressure from the wing tanks to the carburetor/fuel injector.",
        "inspectionNote": "Check mounting gasket, fuel hoses, and drain line for diaphragm leakage."
      },
      {
        "id": "ei-fuel-control",
        "name": "Fuel Control Valve",
        "meshId": "eng_fuel_control_valve",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0.025,
          0.4,
          0.81
        ],
        "preset": "engine",
        "function": "Meters exact fuel flow based on throttle demand and mixture control setting.",
        "inspectionNote": "Check linkage security, full travel to idle-cutoff, and any blue avgas staining."
      },
      {
        "id": "ei-gear-cover",
        "name": "Accessory Gearcase Cover",
        "meshId": "eng_gearcover",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0,
          0.45,
          0.79
        ],
        "preset": "engine",
        "function": "Encloses and seals the rear timing and accessory drive gears (magnetos, oil/fuel pumps).",
        "inspectionNote": "Inspect flange bolts, oil seals, and safety wire on accessory mounting studs."
      },
      {
        "id": "ei-exhaust-muffler",
        "name": "Exhaust Manifold & Muffler",
        "meshId": "eng_exhaust_muffler",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0,
          0.35,
          0.84
        ],
        "preset": "engine",
        "function": "Collects hot exhaust gases from all 4 cylinders and reduces noise while supplying cabin heat.",
        "inspectionNote": "Pressure-check or inspect closely for cracks, loose clamps, and CO leak soot."
      }
    ]
  },
  {
    "id": "landing-gear",
    "title": "Landing Gear",
    "ata": "ATA 32",
    "subtitle": "Fixed tricycle gear, nose oleo strut, shimmy dampener, spring-steel main legs, wheels, tires, and hydraulic disc brakes.",
    "icon": "gear",
    "parts": [
      {
        "id": "lg-nose-strut",
        "name": "Oleo-Pneumatic Nose Strut",
        "meshId": "gear_nose_strut",
        "nodeName": "wheel 1-3",
        "pos3d": [
          0,
          0.18,
          0.87
        ],
        "preset": "front",
        "function": "Absorbs nose landing shocks using compressed air/nitrogen and hydraulic fluid.",
        "inspectionNote": "Check proper strut extension (about 2–3 in.), cleanliness, and fluid leaks."
      },
      {
        "id": "lg-shimmy-damper",
        "name": "Shimmy Dampener",
        "meshId": "gear_shimmy_damper",
        "nodeName": "wheel 1-3",
        "pos3d": [
          0.02,
          0.25,
          0.86
        ],
        "preset": "front",
        "function": "Prevents rapid side-to-side oscillation of the nose wheel during taxi and takeoff.",
        "inspectionNote": "Check mounting hardware, linkage play, and hydraulic seepage."
      },
      {
        "id": "lg-main-spring",
        "name": "Spring-Steel Main Gear Leg",
        "meshId": "gear_main_strut",
        "nodeName": "wheel 2-2",
        "pos3d": [
          -0.08,
          0.2,
          0.67
        ],
        "preset": "side",
        "function": "Tubular spring-steel strut flexes to absorb main landing impact energy.",
        "inspectionNote": "Inspect for paint chips, surface rust, cracks, and fairing alignment."
      },
      {
        "id": "lg-wheels-tires",
        "name": "Main Wheels & Tires",
        "meshId": "gear_main_wheel",
        "nodeName": "wheel 2-1",
        "pos3d": [
          0.114,
          0.08,
          0.67
        ],
        "preset": "side",
        "function": "Support aircraft weight on the ground and transmit braking forces.",
        "inspectionNote": "Check tire pressure, tread depth, sidewall cuts, and slippage marks."
      },
      {
        "id": "hy-master-cyl",
        "name": "Brake Master Cylinders",
        "meshId": "hyd_master_cylinder",
        "nodeName": "cessna 172-1",
        "pos3d": [
          -0.03,
          0.37,
          0.72
        ],
        "preset": "cockpit",
        "function": "Convert pilot toe-pedal force into hydraulic pressure sent to main wheel calipers.",
        "inspectionNote": "Inspect for fluid weeping inside cabin footwell and firm pedal feel."
      },
      {
        "id": "hy-caliper",
        "name": "Main Wheel Brake Caliper",
        "meshId": "hyd_caliper",
        "nodeName": "wheel 2-2",
        "pos3d": [
          -0.114,
          0.11,
          0.66
        ],
        "preset": "side",
        "function": "Clamps friction pads onto the steel brake disc to decelerate the aircraft.",
        "inspectionNote": "Check pad thickness, caliper pin freedom, and hydraulic line chafing."
      },
      {
        "id": "hy-disc",
        "name": "Steel Brake Rotor Disc",
        "meshId": "hyd_rotor_disc",
        "nodeName": "wheel 2-1",
        "pos3d": [
          0.11,
          0.08,
          0.67
        ],
        "preset": "side",
        "function": "Rotates with the main wheel and absorbs kinetic energy as heat during braking.",
        "inspectionNote": "Inspect for scoring, deep grooves, heat bluing, and warping."
      },
      {
        "id": "hy-lines",
        "name": "Hydraulic Brake Lines",
        "meshId": "hyd_brake_lines",
        "nodeName": "cessna 172-1",
        "pos3d": [
          0.08,
          0.22,
          0.67
        ],
        "preset": "side",
        "function": "Route MIL-PRF-5606 hydraulic fluid down each spring-steel gear leg to calipers.",
        "inspectionNote": "Verify P-clamps, routing clearance, and absence of drips or swelling."
      }
    ]
  }
];
