export const PEC_STUDY_DATA = {
  'PH-101': {
    code: 'PH-101',
    name: 'Engineering Physics',
    unitLabel: 'Unit 2 • Electromagnetism & Optics',
    explanation: {
      title: "Maxwell's Equations in Free Space & Matter",
      summary:
        "Maxwell unified electricity and magnetism into four coupled differential/integral equations and introduced displacement current to resolve the inconsistency in Ampere's law for time-varying fields.",
      sections: [
        {
          heading: "1. Gauss's Law for Electricity & Magnetism",
          body: 'Electric charges act as sources and sinks of E-fields, while isolated magnetic monopoles do not exist—magnetic field lines always form closed loops.',
          formula: '∇ · E = ρ / ε₀     |     ∇ · B = 0',
          citation: 'PEC_PH101_Notes.pdf • p.14',
        },
        {
          heading: "2. Faraday's Law of Electromagnetic Induction",
          body: 'A time-varying magnetic flux induces a curling electric field that opposes the change producing it (Lenz’s law negative sign).',
          formula: '∇ × E = − ∂B / ∂t     |     ∮ E · dl = − dΦ_B / dt',
          citation: 'PEC_PH101_Notes.pdf • p.16',
        },
        {
          heading: "3. Ampere-Maxwell Law & Displacement Current",
          body: "For a charging parallel-plate capacitor, conduction current stops inside the dielectric gap. Maxwell added displacement current density J_d = ∂D/∂t so total current remains continuous.",
          formula: '∇ × H = J_c + ∂D / ∂t     where  I_d = ε₀ (dΦ_E / dt)',
          citation: 'My_Class_Notes_Unit2.pdf • p.6',
        },
        {
          heading: '4. EM Wave Velocity in Free Space',
          body: 'Taking the curl of Faraday’s and Ampere-Maxwell equations in source-free vacuum (ρ = 0, J = 0) yields the 3D wave equation with speed c.',
          formula: '∇²E = μ₀ε₀ (∂²E / ∂t²)     ⇒     c = 1 / √(μ₀ε₀) ≈ 3 × 10⁸ m/s',
          citation: 'PEC_PH101_Notes.pdf • p.21',
        },
      ],
      examTip:
        'PEC End-Sem tip: Always write BOTH differential and integral forms in Part (a), then explicitly state J_d = ε₀ ∂E/∂t before deriving the continuity equation for full 8/8 marks.',
    },
    pyqs: [
      {
        id: 'ph-pyq-1',
        year: '2024',
        examType: 'End-Sem',
        marks: 8,
        frequencyBadge: 'Asked 4x • 8 Marks',
        shortTopic: 'Displacement Current & Ampere-Maxwell Law',
        question:
          "Show that Ampere's circuital law is inconsistent for time-varying fields. Derive Maxwell's modification using displacement current and prove I_c = I_d for a charging capacitor.",
        markingScheme: [
          'Take divergence of ∇ × B = μ₀J → 0 = μ₀(∇·J), violating continuity equation (2 marks).',
          'Substitute ∇·J = −∂ρ/∂t and Gauss’s law ρ = ∇·D to obtain J_d = ∂D/∂t (3 marks).',
          'Parallel-plate capacitor proof: I_d = ε₀ d(EA)/dt = ε₀ d(q/ε₀)/dt = dq/dt = I_c (3 marks).',
        ],
      },
      {
        id: 'ph-pyq-2',
        year: '2025',
        examType: 'End-Sem',
        marks: 10,
        frequencyBadge: 'Asked 3x • 10 Marks',
        shortTopic: 'EM Wave Equation in Vacuum',
        question:
          'Starting from Maxwell’s equations in free space, derive the electromagnetic wave equation for E and B, and verify that E, B, and propagation vector k are mutually perpendicular.',
        markingScheme: [
          'Write all four source-free Maxwell equations (ρ = 0, J = 0) (2 marks).',
          'Apply curl identity ∇×(∇×E) = ∇(∇·E) − ∇²E to derive wave equation and c = 1/√(μ₀ε₀) (5 marks).',
          'Use plane-wave substitution to prove k·E = 0, k·B = 0, and k × E = ωB (3 marks).',
        ],
      },
      {
        id: 'ph-pyq-3',
        year: '2023',
        examType: 'Mid-Sem',
        marks: 6,
        frequencyBadge: 'Asked 3x • 6 Marks',
        shortTopic: 'Poynting Vector & Energy Flow',
        question:
          "State and prove Poynting's theorem for electromagnetic energy flow in a linear medium. Explain the physical significance of S = E × H.",
        markingScheme: [
          'Evaluate ∇·(E × H) = H·(∇×E) − E·(∇×H) (2 marks).',
          'Substitute Faraday & Ampere-Maxwell laws to separate Joule loss and stored EM energy density (3 marks).',
          'State S gives instantaneous power flow per unit area (W/m²) (1 mark).',
        ],
      },
      {
        id: 'ph-pyq-4',
        year: '2024',
        examType: 'Mid-Sem',
        marks: 5,
        frequencyBadge: 'Asked 2x • 5 Marks',
        shortTopic: 'Numerical Aperture of Optical Fiber',
        question:
          'Define acceptance angle and numerical aperture (NA) for a step-index optical fiber. Calculate NA if n₁ = 1.48 and n₂ = 1.45.',
        markingScheme: [
          'State definitions + ray diagram at core-cladding interface (2 marks).',
          'Write NA = √(n₁² − n₂²) = √(1.48² − 1.45²) = √(0.0879) ≈ 0.296 (3 marks).',
        ],
      },
    ],
    quiz: [
      {
        question: 'Which Maxwell equation establishes that isolated magnetic monopoles do not exist?',
        options: ['∇ · E = ρ/ε₀', '∇ · B = 0', '∇ × E = −∂B/∂t', '∇ × H = J + ∂D/∂t'],
        correctIndex: 1,
        explanation: 'Zero divergence of B means magnetic flux entering any closed surface equals flux leaving it.',
      },
      {
        question: 'The displacement current density J_d in a dielectric medium is equal to:',
        options: ['ε₀ E', 'μ₀ ∂H/∂t', '∂D/∂t', 'σ E'],
        correctIndex: 2,
        explanation: 'Maxwell added ∂D/∂t (where D = εE) to conduction current J_c to satisfy charge continuity.',
      },
      {
        question: 'For a plane EM wave in vacuum, the ratio |E| / |B| equals:',
        options: ['1 / c', 'c²', 'c', '√(μ₀ε₀)'],
        correctIndex: 2,
        explanation: 'From Faraday’s law on a plane wave, E₀/B₀ = ω/k = c ≈ 3 × 10⁸ m/s.',
      },
      {
        question: 'The SI unit of the Poynting vector S = E × H is:',
        options: ['J/m³', 'W/m²', 'V/m', 'N/C'],
        correctIndex: 1,
        explanation: 'S represents electromagnetic power density (rate of energy transfer per unit area).',
      },
      {
        question: 'Skin depth δ of a good conductor is inversely proportional to:',
        options: ['√f', 'f', '1/f', '√μ₀ only'],
        correctIndex: 0,
        explanation: 'δ = 1 / √(π f μ σ), so higher frequency waves attenuate faster inside conductors.',
      },
    ],
    topicFlashcards: [
      {
        front: 'Differential form of Ampere-Maxwell Law',
        back: '∇ × H = J_c + ∂D/∂t  (resolves inconsistency for time-varying fields)',
        source: 'PEC_PH101_Notes.pdf • p.18',
      },
      {
        front: 'What is Displacement Current (I_d)?',
        back: 'I_d = ε₀ (dΦ_E / dt). Apparent current produced by a changing electric flux across a gap.',
        source: 'My_Class_Notes_Unit2.pdf • p.6',
      },
      {
        front: 'EM Wave Speed in Free Space',
        back: 'c = 1 / √(μ₀ε₀) ≈ 3 × 10⁸ m/s',
        source: 'PEC_PH101_Notes.pdf • p.21',
      },
      {
        front: 'Poynting Vector (S)',
        back: 'S = E × H  (W/m²) — direction and magnitude of EM power flow per unit area.',
        source: 'PEC_PH101_Notes.pdf • p.24',
      },
      {
        front: 'Intrinsic Impedance of Free Space (η₀)',
        back: 'η₀ = √(μ₀ / ε₀) ≈ 377 Ω = 120π Ω',
        source: 'PEC_PH101_Notes.pdf • p.22',
      },
    ],
    chapterFlashcards: [
      { front: "Gauss's Law (Electricity)", back: '∇ · D = ρ  |  ∮ E · dA = Q_enc / ε₀', source: 'p.14' },
      { front: "Gauss's Law (Magnetism)", back: '∇ · B = 0  (no magnetic monopoles)', source: 'p.14' },
      { front: "Faraday's Law", back: '∇ × E = −∂B/∂t  (changing B curls E)', source: 'p.16' },
      { front: 'Ampere-Maxwell Law', back: '∇ × H = J_c + ∂D/∂t', source: 'p.18' },
      { front: 'Continuity Equation', back: '∇ · J + ∂ρ/∂t = 0  (charge conservation)', source: 'p.17' },
      { front: 'Displacement Current Formula', back: 'I_d = ε₀ dΦ_E/dt = ε₀ A dE/dt', source: 'Notes p.6' },
      { front: 'Wave Speed in Free Space', back: 'c = 1 / √(μ₀ε₀) ≈ 3 × 10⁸ m/s', source: 'p.21' },
      { front: 'Wave Speed in Dielectric', back: 'v = 1 / √(με) = c / √(μ_r ε_r)', source: 'p.21' },
      { front: 'Poynting Vector', back: 'S = E × H  (W/m²)', source: 'p.24' },
      { front: 'EM Energy Density (u)', back: 'u = ½ ε₀E² + ½ (B²/μ₀)', source: 'p.25' },
      { front: 'Intrinsic Impedance (η₀)', back: 'η₀ = E₀/H₀ = √(μ₀/ε₀) ≈ 377 Ω', source: 'p.22' },
      { front: 'Skin Depth (δ)', back: 'δ = 1 / √(π f μ σ)', source: 'p.28' },
      { front: 'Boundary Condition: Tangential E', back: 'E₁t = E₂t  (always continuous)', source: 'p.20' },
      { front: 'Boundary Condition: Normal D', back: 'D₁n − D₂n = σ_f  (free surface charge)', source: 'p.20' },
      { front: 'Brewster’s Angle', back: 'tan θ_B = n₂ / n₁  (zero reflected p-polarized wave)', source: 'Optics p.4' },
      { front: 'Numerical Aperture (NA)', back: 'NA = sin θ_max = √(n₁² − n₂²)', source: 'Fiber p.2' },
      { front: 'V-Number (Normalized Frequency)', back: 'V = (2πa / λ) · NA  (single mode if V < 2.405)', source: 'Fiber p.5' },
      { front: 'Population Inversion', back: 'N₂ > N₁ — essential prerequisite for lasing action', source: 'Laser p.3' },
      { front: 'Einstein Coefficient Ratio', back: 'A₂₁ / B₂₁ = 8πhν³ / c³', source: 'Laser p.5' },
      { front: 'de Broglie Wavelength', back: 'λ = h / p = h / √(2mE)', source: 'Quantum p.2' },
    ],
    cheatSheet: {
      title: 'PH-101 Electromagnetism Cheat Sheet',
      formulas: [
        { label: "Gauss's Laws", expr: '∇·D = ρ   |   ∇·B = 0', note: 'Static & dynamic' },
        { label: 'Faraday & Ampere', expr: '∇×E = −∂B/∂t   |   ∇×H = J_c + ∂D/∂t', note: 'Core coupled pair' },
        { label: 'EM Wave Speed', expr: 'c = 1/√(μ₀ε₀) ≈ 3×10⁸ m/s', note: 'Free space' },
        { label: 'Poynting Vector', expr: 'S = E × H  (W/m²)', note: 'Energy flux' },
        { label: 'Skin Depth', expr: 'δ = 1 / √(πfμσ)', note: 'Good conductor' },
        { label: 'Optical Fiber NA', expr: 'NA = √(n₁² − n₂²)', note: 'Step-index' },
      ],
      definitions: [
        'Displacement Current: Time-varying electric flux term ensuring continuity inside capacitors.',
        'Transverse Wave Property: k·E = 0 and k·B = 0 — fields oscillate perpendicular to wave travel.',
      ],
      mistakes: [
        'Dropping the negative sign in Faraday’s law (∇×E = −∂B/∂t).',
        'Mixing up B and H (remember B = μ₀H in free space, not ε₀H).',
        'Forgetting SI units when computing Poynting vector or numerical aperture.',
      ],
    },
  },

  'ES-2305': {
    code: 'ES-2305',
    name: 'Basic Electrical & Electronics',
    unitLabel: 'Unit 1 • DC/AC Networks & Theorems',
    explanation: {
      title: "Thevenin's & Norton's Equivalent Circuits",
      summary:
        'Network theorems collapse complex multi-loop linear bilateral circuits into a single voltage or current source with equivalent resistance across the load terminals A–B.',
      sections: [
        {
          heading: "1. Thevenin's Theorem",
          body: 'Any linear two-terminal network can be replaced by an ideal voltage source V_th (open-circuit voltage across A–B) in series with R_th (resistance seen looking back with independent sources turned off).',
          formula: 'I_L = V_th / (R_th + R_L)     |     P_max = V_th² / (4 R_th)  at R_L = R_th',
          citation: 'PEC_ES2305_Notes.pdf • p.11',
        },
        {
          heading: "2. Norton's Theorem & Source Equivalence",
          body: "Replace the circuit by an ideal current source I_N (short-circuit current from A to B) in parallel with R_N = R_th.",
          formula: 'I_N = V_th / R_th     |     I_L = I_N · [R_N / (R_N + R_L)]',
          citation: 'Prof_Important_Questions.pdf • p.3',
        },
        {
          heading: '3. Handling Dependent Sources',
          body: 'Never deactivate dependent sources! Keep them active and compute R_th = V_oc / I_sc (or apply a 1V test source at A–B with independent sources killed).',
          formula: 'R_th = V_test / I_test   (independent sources = 0)',
          citation: 'PEC_ES2305_Notes.pdf • p.15',
        },
      ],
      examTip:
        'Kill voltage sources by SHORT-circuiting them and current sources by OPEN-circuiting them. Always redraw the circuit before computing R_th so you do not miss parallel branches.',
    },
    pyqs: [
      {
        id: 'es-pyq-1',
        year: '2024',
        examType: 'End-Sem',
        marks: 8,
        frequencyBadge: 'Asked 5x • 8 Marks',
        shortTopic: "Thevenin's Equivalent & Max Power",
        question:
          "Find Thevenin's equivalent across load R_L for a two-mesh bridge network and determine the value of R_L for maximum power transfer along with P_max.",
        markingScheme: [
          'Remove R_L and solve KVL/nodal equations for V_th (3 marks).',
          'Short voltage sources, open current sources, compute R_th (3 marks).',
          'Apply R_L = R_th and calculate P_max = V_th² / (4R_th) (2 marks).',
        ],
      },
      {
        id: 'es-pyq-2',
        year: '2025',
        examType: 'End-Sem',
        marks: 7,
        frequencyBadge: 'Asked 3x • 7 Marks',
        shortTopic: 'Superposition Theorem',
        question:
          'Explain why Superposition Theorem cannot be applied directly to compute power. Verify I in the 6Ω branch using Superposition.',
        markingScheme: [
          'Power P = I²R is non-linear; superposition requires linearity (2 marks).',
          'Find branch currents I₁, I₂ with each source active individually (4 marks).',
          'Algebraically sum I = I₁ + I₂ with correct reference polarity (1 mark).',
        ],
      },
      {
        id: 'es-pyq-3',
        year: '2023',
        examType: 'Mid-Sem',
        marks: 6,
        frequencyBadge: 'Asked 3x • 6 Marks',
        shortTopic: 'Series RLC Resonance',
        question:
          'Derive the resonant frequency f₀ and Quality Factor (Q) of a series RLC circuit. Calculate bandwidth if f₀ = 1 kHz and Q = 25.',
        markingScheme: [
          'Set X_L = X_C → ω₀ = 1/√(LC) (2 marks).',
          'Derive Q = ω₀L / R = (1/R)√(L/C) (2 marks).',
          'BW = f₀ / Q = 1000 / 25 = 40 Hz (2 marks).',
        ],
      },
    ],
    quiz: [
      {
        question: 'When finding R_th, an ideal independent current source is replaced by a(n):',
        options: ['Short circuit', 'Open circuit', '1 Ω resistor', 'Ground node'],
        correctIndex: 1,
        explanation: 'Setting a current source to 0 A means zero current flows — an open circuit.',
      },
      {
        question: 'Maximum power transfer occurs in a DC circuit when:',
        options: ['R_L = 0', 'R_L = R_th / 2', 'R_L = R_th', 'R_L = 2 R_th'],
        correctIndex: 2,
        explanation: 'At R_L = R_th, maximum power P_max = V_th²/(4R_th) is delivered at 50% efficiency.',
      },
      {
        question: 'Superposition Theorem does NOT directly apply to:',
        options: ['Branch voltage', 'Branch current', 'Dissipated power', 'Linear resistors'],
        correctIndex: 2,
        explanation: 'Power varies quadratically with V or I, violating homogeneity and additivity.',
      },
      {
        question: 'At series RLC resonance, the circuit power factor is:',
        options: ['0 lagging', '0.5 leading', '1 (unity)', '0 leading'],
        correctIndex: 2,
        explanation: 'X_L cancels X_C at resonance, leaving pure resistance R with zero phase angle.',
      },
      {
        question: 'The efficiency of a transformer is maximum when:',
        options: ['Copper loss = 2 × Core loss', 'Copper loss = Core loss', 'Power factor = 0', 'Load is zero'],
        correctIndex: 1,
        explanation: 'Variable I²R copper loss equals constant iron (core) loss at peak efficiency.',
      },
    ],
    topicFlashcards: [
      { front: "Thevenin's Load Current", back: 'I_L = V_th / (R_th + R_L)', source: 'ES-2305 p.11' },
      { front: "Norton's Equivalent Current", back: 'I_N = I_sc = V_th / R_th  (parallel with R_N = R_th)', source: 'Notes p.3' },
      { front: 'Max Power Transfer Formula', back: 'P_max = V_th² / (4 R_th) when R_L = R_th (50% efficiency)', source: 'ES-2305 p.14' },
      { front: 'Killing Independent Sources', back: 'Voltage Source → Short  |  Current Source → Open', source: 'ES-2305 p.12' },
      { front: 'Dependent Source Rule', back: 'Never deactivate! Use R_th = V_oc / I_sc or 1V test source.', source: 'ES-2305 p.15' },
    ],
    chapterFlashcards: [
      { front: 'KCL Statement', back: '∑ I_in = ∑ I_out at any node (conservation of charge)', source: 'p.2' },
      { front: 'KVL Statement', back: '∑ V = 0 around any closed loop (conservation of energy)', source: 'p.3' },
      { front: "Thevenin's Theorem", back: 'Linear network → V_th in series with R_th', source: 'p.11' },
      { front: "Norton's Theorem", back: 'Linear network → I_N in parallel with R_N', source: 'p.12' },
      { front: 'Source Transformation', back: 'V_s series R ↔ I_s = V_s/R parallel R', source: 'p.8' },
      { front: 'Max Power Condition (DC)', back: 'R_L = R_th  →  P_max = V_th² / (4 R_th)', source: 'p.14' },
      { front: 'Max Power Condition (AC)', back: 'Z_L = Z_th* (complex conjugate)', source: 'p.22' },
      { front: 'Series Resonance Frequency', back: 'f₀ = 1 / (2π√LC)', source: 'p.24' },
      { front: 'Quality Factor (Q)', back: 'Q = ω₀L / R = f₀ / BW', source: 'p.25' },
      { front: 'RMS Value of Sine Wave', back: 'V_rms = V_m / √2 ≈ 0.707 V_m', source: 'p.19' },
      { front: 'Form Factor (Sine Wave)', back: 'V_rms / V_avg = 1.11', source: 'p.20' },
      { front: '3-Phase Star Connection', back: 'V_L = √3 V_ph  |  I_L = I_ph', source: 'p.28' },
      { front: '3-Phase Delta Connection', back: 'V_L = V_ph  |  I_L = √3 I_ph', source: 'p.29' },
      { front: 'Active Power (3-Phase)', back: 'P = √3 V_L I_L cos φ', source: 'p.30' },
      { front: 'Transformer EMF Equation', back: 'E = 4.44 f N Φ_m', source: 'p.33' },
      { front: 'Max Transformer Efficiency', back: 'Copper loss (I²R) = Core (Iron) loss', source: 'p.36' },
      { front: 'Diode Knee Voltage (Si)', back: '≈ 0.7 V (Ge ≈ 0.3 V)', source: 'Elec p.2' },
      { front: 'Bridge Rectifier Ripple Factor', back: 'γ = 0.482  (efficiency 81.2%)', source: 'Elec p.5' },
      { front: 'BJT Current Gain Relation', back: 'β = α / (1 − α)  |  I_E = I_B + I_C', source: 'Elec p.9' },
      { front: 'Ideal Op-Amp Non-Inverting Gain', back: 'A_v = 1 + (R_f / R_in)', source: 'Elec p.14' },
    ],
    cheatSheet: {
      title: 'ES-2305 Networks & AC Cheat Sheet',
      formulas: [
        { label: "Thevenin's Law", expr: 'I_L = V_th / (R_th + R_L)', note: 'DC linear' },
        { label: 'Max Power', expr: 'P_max = V_th² / (4R_th)', note: '50% efficiency' },
        { label: 'RLC Resonance', expr: 'f₀ = 1 / (2π√LC)', note: 'Z = R, pf = 1' },
        { label: 'Quality Factor', expr: 'Q = f₀/BW = ω₀L/R', note: 'Selectivity' },
        { label: 'Transformer EMF', expr: 'E = 4.44 f N Φ_m', note: 'RMS induced' },
        { label: '3-Phase Power', expr: 'P = √3 V_L I_L cos φ', note: 'Balanced load' },
      ],
      definitions: [
        'Bilateral Network: Characteristics remain unchanged if current direction is reversed.',
        'Virtual Short (Op-Amp): Negative feedback forces V⁺ ≈ V⁻ with zero input current.',
      ],
      mistakes: [
        'Shorting current sources instead of opening them when computing R_th.',
        'Adding powers directly during Superposition Theorem.',
      ],
    },
  },

  'CS-101': {
    code: 'CS-101',
    name: 'Programming in C++',
    unitLabel: 'Unit 3 • Pointers, Memory & OOP',
    explanation: {
      title: 'Pointers, Dynamic Memory & Singly Linked Lists',
      summary:
        'Pointers store raw memory addresses and unlock heap allocation (`new`/`delete`), pass-by-reference efficiency, and dynamic data structures like linked lists.',
      sections: [
        {
          heading: '1. Pointer Basics & Arithmetic',
          body: 'Use `&` (address-of) to get a variable’s address and `*` (dereference) to read/write its value. Incrementing `int* ptr` moves forward by `sizeof(int)` (typically 4 bytes), not 1 byte.',
          formula: 'int x = 10;  int* p = &x;  *p = 25;  // x is now 25',
          citation: 'PEC_CS101_Notes.pdf • p.27',
        },
        {
          heading: '2. Heap Allocation (new / delete)',
          body: 'Stack variables auto-destroy at scope exit; heap memory lives until explicitly freed. Always pair `new[]` with `delete[]` and set dangling pointers to `nullptr`.',
          formula: 'int* arr = new int[n];  /* ... */  delete[] arr;  arr = nullptr;',
          citation: 'PEC_CS101_Notes.pdf • p.31',
        },
        {
          heading: '3. Linked List Node Insertion at Head',
          body: 'Inserting at head takes O(1) time without shifting elements. Point the new node to current `head` BEFORE updating `head` to avoid losing the rest of the list.',
          formula: 'Node* temp = new Node(val);  temp->next = head;  head = temp;',
          citation: 'PEC_CS101_Notes.pdf • p.35',
        },
      ],
      examTip:
        'Dry-run pointer tracing exams by drawing memory boxes with dummy addresses (0x100, 0x104). Professors award full partial credit for clear address diagrams!',
    },
    pyqs: [
      {
        id: 'cs-pyq-1',
        year: '2024',
        examType: 'End-Sem',
        marks: 8,
        frequencyBadge: 'Asked 4x • 8 Marks',
        shortTopic: 'Linked List Reversal & Insertion',
        question:
          'Write a C++ function to reverse a singly linked list in-place using three pointers (`prev`, `curr`, `next`). State time and space complexity.',
        markingScheme: [
          'Define Node struct with data and next pointer (1 mark).',
          'Correct loop: next = curr->next; curr->next = prev; prev = curr; curr = next; (5 marks).',
          'State Time: O(n), Auxiliary Space: O(1) (2 marks).',
        ],
      },
      {
        id: 'cs-pyq-2',
        year: '2025',
        examType: 'End-Sem',
        marks: 7,
        frequencyBadge: 'Asked 3x • 7 Marks',
        shortTopic: 'Deep Copy vs Shallow Copy',
        question:
          'Differentiate between shallow copy and deep copy in C++ with a class containing a dynamically allocated pointer. Write its copy constructor.',
        markingScheme: [
          'Explain double-free crash caused by default shallow copy (2 marks).',
          'Write `MyClass(const MyClass& obj)` allocating new heap block (4 marks).',
          'Include matching destructor freeing memory cleanly (1 mark).',
        ],
      },
      {
        id: 'cs-pyq-3',
        year: '2023',
        examType: 'Mid-Sem',
        marks: 6,
        frequencyBadge: 'Asked 3x • 6 Marks',
        shortTopic: 'Runtime Polymorphism & Virtual Functions',
        question:
          'Explain virtual functions and vtable dispatch in C++. Show via a short snippet how base class pointers invoke derived class overrides.',
        markingScheme: [
          'Concept of dynamic binding via vptr/vtable (2 marks).',
          'Correct `virtual void show()` and `override` snippet (3 marks).',
          'Mention why virtual destructor is needed for polymorphic base classes (1 mark).',
        ],
      },
    ],
    quiz: [
      {
        question: 'If `int* p = 0x100` on a 4-byte int system, what is `p + 2`?',
        options: ['0x102', '0x104', '0x108', '0x200'],
        correctIndex: 2,
        explanation: 'Pointer arithmetic scales by sizeof(T): 0x100 + 2 × 4 = 0x108.',
      },
      {
        question: 'Which operator properly frees memory allocated with `new int[10]`?',
        options: ['free(p)', 'delete p', 'delete[] p', 'p.clear()'],
        correctIndex: 2,
        explanation: 'Array allocations must always be paired with `delete[]` to avoid undefined behavior.',
      },
      {
        question: 'Time complexity to insert a node at the head of a singly linked list is:',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
        correctIndex: 0,
        explanation: 'Only two pointer assignments are required regardless of list length.',
      },
      {
        question: 'Runtime polymorphism in C++ is achieved using:',
        options: ['Function overloading', 'Operator overloading', 'Virtual functions', 'Templates'],
        correctIndex: 2,
        explanation: 'Virtual functions resolve calls at runtime using the object’s vtable.',
      },
      {
        question: 'A pointer holding the address of already-deallocated heap memory is called a:',
        options: ['Null pointer', 'Void pointer', 'Dangling pointer', 'Wild pointer'],
        correctIndex: 2,
        explanation: 'Always assign `nullptr` after `delete` to avoid dereferencing dangling pointers.',
      },
    ],
    topicFlashcards: [
      { front: 'Pointer Arithmetic Rule', back: 'p + k advances by k × sizeof(*p) bytes', source: 'CS-101 p.27' },
      { front: 'Head Insertion (Linked List)', back: 'temp->next = head; head = temp;  // O(1)', source: 'CS-101 p.35' },
      { front: 'Dangling vs Wild Pointer', back: 'Dangling: freed memory | Wild: uninitialized garbage address', source: 'CS-101 p.32' },
      { front: 'Shallow vs Deep Copy', back: 'Shallow copies pointer address; Deep allocates independent heap copy', source: 'CS-101 p.41' },
      { front: 'Virtual Function Purpose', back: 'Enables runtime polymorphism via vptr/vtable dispatch', source: 'CS-101 p.48' },
    ],
    chapterFlashcards: [
      { front: 'Address-of vs Dereference', back: '&x gives address | *p accesses value at address p', source: 'p.27' },
      { front: 'nullptr Advantage', back: 'Type-safe null pointer literal (preferred over NULL/0)', source: 'p.28' },
      { front: 'new / delete', back: 'Allocates/frees single object on heap and calls ctor/dtor', source: 'p.31' },
      { front: 'new[] / delete[]', back: 'Allocates/frees dynamic array on heap safely', source: 'p.31' },
      { front: 'Pass by Reference', back: 'void f(int& x) avoids copying and mutates caller variable', source: 'p.22' },
      { front: 'const int* vs int* const', back: 'Pointer to const int vs constant pointer to mutable int', source: 'p.29' },
      { front: 'Memory Leak', back: 'Heap block loses all references without being deleted', source: 'p.32' },
      { front: 'Linked List Traversal', back: 'while (curr != nullptr) { curr = curr->next; } // O(n)', source: 'p.34' },
      { front: 'Reverse Linked List (Iterative)', back: '3 pointers: prev, curr, next — O(n) time, O(1) space', source: 'p.37' },
      { front: 'Copy Constructor Signature', back: 'ClassName(const ClassName& other)', source: 'p.40' },
      { front: 'Rule of Three', back: 'If custom dtor needed, write copy ctor & copy assignment too', source: 'p.42' },
      { front: 'Encapsulation', back: 'Bundling data + methods inside class with access control', source: 'p.38' },
      { front: 'Pure Virtual Function', back: 'virtual void draw() = 0;  (makes class abstract)', source: 'p.49' },
      { front: 'Virtual Destructor', back: 'Ensures derived dtor runs when deleted via base pointer', source: 'p.50' },
      { front: 'Friend Function', back: 'Non-member granted access to private/protected members', source: 'p.44' },
      { front: 'Static Data Member', back: 'Single copy shared by all instances of the class', source: 'p.45' },
      { front: 'Function Template', back: 'template<typename T> T add(T a, T b)', source: 'p.53' },
      { front: 'std::vector push_back', back: 'Amortized O(1) insertion at end with dynamic resizing', source: 'STL p.3' },
      { front: 'Recursion Base Case', back: 'Terminating condition preventing stack overflow', source: 'p.19' },
      { front: 'Binary Search Complexity', back: 'O(log n) time on sorted random-access array', source: 'p.15' },
    ],
    cheatSheet: {
      title: 'CS-101 Pointers & OOP Cheat Sheet',
      formulas: [
        { label: 'Pointer Offset', expr: 'addr(p + k) = addr(p) + k × sizeof(T)', note: 'Scaled' },
        { label: 'Heap Array', expr: 'int* a = new int[n]; delete[] a;', note: 'No leak' },
        { label: 'LL Head Insert', expr: 'temp->next = head; head = temp;', note: 'O(1)' },
        { label: 'LL Reverse', expr: 'prev=nullptr; curr=head; ...', note: 'O(n) / O(1)' },
        { label: 'Abstract Class', expr: 'virtual void f() = 0;', note: 'Pure virtual' },
        { label: 'Vector Cost', expr: 'access O(1) | push_back O(1)*', note: 'Amortized' },
      ],
      definitions: [
        'vtable: Compiler-generated lookup table of virtual function addresses per class.',
        'Shallow Copy: Copies pointer bits only — leads to double-free on destruction.',
      ],
      mistakes: [
        'Assigning `head = temp` before `temp->next = head` (drops entire list).',
        'Calling `delete` instead of `delete[]` for dynamic arrays.',
      ],
    },
  },

  'MA-101': {
    code: 'MA-101',
    name: 'Calculus & Linear Algebra',
    unitLabel: 'Unit 2 • Eigenvalues & Vector Calculus',
    explanation: {
      title: 'Eigenvalues, Diagonalization & Cayley-Hamilton',
      summary:
        'Eigenvalues reveal how a matrix stretches space along invariant directions (eigenvectors). Cayley-Hamilton lets you compute high matrix powers and A⁻¹ without tedious row operations.',
      sections: [
        {
          heading: '1. Characteristic Equation & Properties',
          body: 'Solve det(A − λI) = 0 to find eigenvalues λᵢ. Always sanity-check with Trace and Determinant shortcuts immediately after solving!',
          formula: '∑ λᵢ = Trace(A)     |     ∏ λᵢ = det(A)',
          citation: 'PEC_MA101_Notes.pdf • p.19',
        },
        {
          heading: '2. Cayley-Hamilton Theorem',
          body: 'Every square matrix satisfies its own characteristic polynomial p(λ) = 0. Replace λ with A and constant c with cI to solve for A⁻¹ or Aⁿ.',
          formula: 'A³ − c₂A² + c₁A − c₀I = 0   ⇒   A⁻¹ = (A² − c₂A + c₁I) / c₀',
          citation: 'PEC_MA101_Notes.pdf • p.22',
        },
        {
          heading: '3. Diagonalization (A = P D P⁻¹)',
          body: 'An n×n matrix is diagonalizable if it has n linearly independent eigenvectors (placed as columns of P).',
          formula: 'P⁻¹ A P = D = diag(λ₁, λ₂, …, λₙ)   ⇒   Aᵏ = P Dᵏ P⁻¹',
          citation: 'PEC_MA101_Notes.pdf • p.25',
        },
      ],
      examTip:
        'Always verify ∑λ = tr(A) and ∏λ = det(A) in 10 seconds before writing eigenvectors—one sign mistake in the characteristic cubic ruins the entire 10-mark question.',
    },
    pyqs: [
      {
        id: 'ma-pyq-1',
        year: '2024',
        examType: 'End-Sem',
        marks: 8,
        frequencyBadge: 'Asked 4x • 8 Marks',
        shortTopic: 'Cayley-Hamilton Theorem & A⁻¹',
        question:
          'Verify Cayley-Hamilton theorem for a given 3×3 matrix A, and hence compute A⁻¹ and A⁴.',
        markingScheme: [
          'Expand det(A − λI) = 0 accurately (2 marks).',
          'Compute A², A³ and substitute into polynomial to prove = 0 (4 marks).',
          'Multiply by A⁻¹ to isolate A⁻¹ and reduce A⁴ (2 marks).',
        ],
      },
      {
        id: 'ma-pyq-2',
        year: '2025',
        examType: 'End-Sem',
        marks: 10,
        frequencyBadge: 'Asked 3x • 10 Marks',
        shortTopic: 'Matrix Diagonalization',
        question:
          'Find the eigenvalues and eigenvectors of symmetric matrix A. Form orthogonal modal matrix P and verify PᵀAP = D.',
        markingScheme: [
          'Find eigenvalues λ₁, λ₂, λ₃ (3 marks).',
          'Compute linearly independent eigenvectors and normalize (4 marks).',
          'Assemble P and confirm diagonal D (3 marks).',
        ],
      },
      {
        id: 'ma-pyq-3',
        year: '2023',
        examType: 'Mid-Sem',
        marks: 6,
        frequencyBadge: 'Asked 3x • 6 Marks',
        shortTopic: 'Gauss Divergence Theorem',
        question:
          'Evaluate ∬_S F · n dS over a closed cube or cylinder using Gauss Divergence Theorem.',
        markingScheme: [
          'State ∬_S F·n dS = ∭_V (∇·F) dV (1 mark).',
          'Compute divergence ∇·F correctly (2 marks).',
          'Evaluate triple integral with proper limits (3 marks).',
        ],
      },
    ],
    quiz: [
      {
        question: 'If eigenvalues of a 3×3 matrix are 2, 3, and −1, what is det(A)?',
        options: ['4', '−6', '6', '5'],
        correctIndex: 1,
        explanation: 'Determinant equals the product of eigenvalues: 2 × 3 × (−1) = −6.',
      },
      {
        question: 'Sum of the eigenvalues of matrix A always equals:',
        options: ['det(A)', 'Rank(A)', 'Trace(A)', 'Nullity(A)'],
        correctIndex: 2,
        explanation: '∑λᵢ = sum of main diagonal entries = Trace(A).',
      },
      {
        question: 'If λ is an eigenvalue of invertible matrix A, then an eigenvalue of A⁻¹ is:',
        options: ['−λ', 'λ²', '1 / λ', 'λ'],
        correctIndex: 2,
        explanation: 'From Ax = λx, multiplying by A⁻¹ gives x = λA⁻¹x ⇒ A⁻¹x = (1/λ)x.',
      },
      {
        question: 'Eigenvalues of a real symmetric matrix are always:',
        options: ['Purely imaginary', 'Real', 'Negative', 'Equal to 1'],
        correctIndex: 1,
        explanation: 'Spectral theorem guarantees real eigenvalues and orthogonal eigenvectors.',
      },
      {
        question: 'Stokes’ Theorem relates a closed line integral to a surface integral of:',
        options: ['∇ · F', '∇ f', '∇ × F', '∇² f'],
        correctIndex: 2,
        explanation: '∮_C F·dr = ∬_S (∇ × F)·n dS.',
      },
    ],
    topicFlashcards: [
      { front: 'Trace & Determinant Check', back: '∑λᵢ = Trace(A)   |   ∏λᵢ = det(A)', source: 'MA-101 p.19' },
      { front: 'Cayley-Hamilton Theorem', back: 'Every square matrix satisfies its own characteristic equation.', source: 'MA-101 p.22' },
      { front: 'Eigenvalue of Aᵏ', back: 'If Av = λv, then Aᵏv = λᵏv (same eigenvector v).', source: 'MA-101 p.20' },
      { front: 'Diagonalization Formula', back: 'D = P⁻¹AP  and  Aᵏ = PDᵏP⁻¹', source: 'MA-101 p.25' },
      { front: 'Real Symmetric Property', back: 'All eigenvalues are real; distinct eigenvectors are orthogonal.', source: 'MA-101 p.24' },
    ],
    chapterFlashcards: [
      { front: 'Characteristic Equation', back: 'det(A − λI) = 0', source: 'p.18' },
      { front: 'Trace Property', back: '∑ λᵢ = ∑ a_ii (sum of diagonal entries)', source: 'p.19' },
      { front: 'Determinant Property', back: 'det(A) = ∏ λᵢ', source: 'p.19' },
      { front: 'Cayley-Hamilton', back: 'Matrix A satisfies p(A) = 0', source: 'p.22' },
      { front: 'Eigenvalues of Aᵀ', back: 'Same as eigenvalues of A', source: 'p.20' },
      { front: 'Eigenvalues of A⁻¹', back: '1 / λᵢ  (provided det(A) ≠ 0)', source: 'p.20' },
      { front: 'Rank-Nullity Theorem', back: 'rank(A) + nullity(A) = n (number of columns)', source: 'p.11' },
      { front: 'Consistency (Rouché-Capelli)', back: 'Consistent iff rank(A) = rank([A|b])', source: 'p.13' },
      { front: 'Orthogonal Matrix', back: 'Pᵀ = P⁻¹  and  det(P) = ±1', source: 'p.24' },
      { front: 'Diagonalizable Condition', back: 'n linearly independent eigenvectors exist (AM = GM)', source: 'p.25' },
      { front: 'Gradient (∇f)', back: 'Points in direction of steepest ascent', source: 'Vec p.2' },
      { front: 'Divergence (∇·F)', back: 'Scalar measure of outward flux per unit volume', source: 'Vec p.4' },
      { front: 'Curl (∇×F)', back: 'Vector measure of local rotation; 0 ⇒ irrotational', source: 'Vec p.5' },
      { front: 'Solenoidal Field', back: '∇ · F = 0 everywhere', source: 'Vec p.4' },
      { front: 'Conservative Field', back: '∇ × F = 0 ⇒ F = ∇φ', source: 'Vec p.6' },
      { front: 'Gauss Divergence Theorem', back: '∬_S F·n dS = ∭_V (∇·F) dV', source: 'Vec p.9' },
      { front: 'Stokes’ Theorem', back: '∮_C F·dr = ∬_S (∇×F)·n dS', source: 'Vec p.11' },
      { front: "Green's Theorem (2D)", back: '∮ (P dx + Q dy) = ∬ (∂Q/∂x − ∂P/∂y) dA', source: 'Vec p.8' },
      { front: 'Euler’s Homogeneous Theorem', back: 'x f_x + y f_y = n f', source: 'Calc p.7' },
      { front: 'Local Min Condition (2D)', back: 'rt − s² > 0 and r = f_xx > 0', source: 'Calc p.11' },
    ],
    cheatSheet: {
      title: 'MA-101 Eigenvalues & Vector Calc Sheet',
      formulas: [
        { label: 'Char. Eq.', expr: 'det(A − λI) = 0', note: 'Find λ' },
        { label: 'Sanity Check', expr: '∑λ = tr(A)  |  ∏λ = det(A)', note: '10s check' },
        { label: 'Diagonalize', expr: 'Aᵏ = P Dᵏ P⁻¹', note: 'Modal matrix P' },
        { label: 'Rank-Nullity', expr: 'rank(A) + nullity(A) = n', note: 'Columns n' },
        { label: 'Divergence Thm', expr: '∬ F·n dS = ∭ (∇·F) dV', note: 'Closed S' },
        { label: 'Stokes’ Thm', expr: '∮ F·dr = ∬ (∇×F)·n dS', note: 'Open S' },
      ],
      definitions: [
        'Algebraic vs Geometric Multiplicity: Root multiplicity vs dimension of eigenspace.',
        'Solenoidal / Irrotational: ∇·F = 0 (zero divergence) / ∇×F = 0 (zero curl).',
      ],
      mistakes: [
        'Forgetting to multiply constant term by identity matrix I in Cayley-Hamilton.',
        'Mixing up surface normal orientation when applying Stokes’ theorem.',
      ],
    },
  },
};

export function getStudyPack(subjectCode) {
  return PEC_STUDY_DATA[subjectCode] || PEC_STUDY_DATA['PH-101'];
}

export function generateExplanationForQuery(subjectCode, topic, personalFileNames = []) {
  const pack = getStudyPack(subjectCode);
  const cleanTopic = (topic || '').trim();
  const lower = cleanTopic.toLowerCase();

  // If query closely matches the default hero topic, return curated explanation
  if (
    !cleanTopic ||
    lower === pack.explanation.title.toLowerCase() ||
    lower.includes('maxwell') && subjectCode === 'PH-101' ||
    lower.includes('thevenin') && subjectCode === 'ES-2305' ||
    lower.includes('pointer') && subjectCode === 'CS-101' ||
    lower.includes('eigen') && subjectCode === 'MA-101'
  ) {
    return pack.explanation;
  }

  // Check if query matches one of the PYQs directly
  const matchedPyq = pack.pyqs.find(
    (p) =>
      lower.includes(p.shortTopic.toLowerCase()) ||
      p.shortTopic.toLowerCase().includes(lower) ||
      p.question.toLowerCase().includes(lower.slice(0, Math.min(22, lower.length)))
  );

  const primaryCitation = `PEC_${pack.code.replace('-', '')}_Notes.pdf • p.18`;
  const userCitation =
    personalFileNames.length > 0
      ? `${personalFileNames[0]} • p.4`
      : primaryCitation;

  if (matchedPyq) {
    return {
      title: `Solved PYQ (${matchedPyq.examType} ${matchedPyq.year}): ${matchedPyq.shortTopic}`,
      summary: matchedPyq.question,
      sections: [
        {
          heading: '1. Exam Context & Marking Weight',
          body: `This question is tagged "${matchedPyq.frequencyBadge}" in the PEC Chandigarh archive. Structure your answer in numbered steps to capture every partial mark.`,
          formula: pack.cheatSheet.formulas[0]?.expr || '',
          citation: primaryCitation,
        },
        ...matchedPyq.markingScheme.map((step, i) => ({
          heading: `${i + 2}. Step ${i + 1} Solution`,
          body: step,
          citation: i === 1 ? userCitation : primaryCitation,
        })),
      ],
      examTip:
        'Present final units, box the concluding equation, and draw a labeled schematic/diagram wherever applicable to lock full marks.',
    };
  }

  // Smart structured fallback for any custom user question
  return {
    title: cleanTopic,
    summary: `Synthesized explanation for "${cleanTopic}" scoped to ${pack.code} (${pack.name}) using your active PEC official syllabus pack and uploaded class notes.`,
    sections: [
      {
        heading: '1. Core Concept & Intuition',
        body: `In ${pack.code}, "${cleanTopic}" builds directly on ${pack.unitLabel}. Focus on the underlying physical or logical principle first before memorizing derived cases.`,
        citation: primaryCitation,
      },
      {
        heading: '2. Key Relationship / Formula to Remember',
        body: `Anchor your written derivation with the canonical ${pack.code} relation below, explicitly defining each variable and boundary assumption.`,
        formula: pack.cheatSheet.formulas[0]?.expr || pack.explanation.sections[0]?.formula || '',
        citation: userCitation,
      },
      {
        heading: '3. How PEC Examiners Test This',
        body: `Typical Mid-Sem/End-Sem framing asks for a short definition (2 marks), a step-by-step derivation or code/circuit trace (4–5 marks), and a quick numerical or edge case (1–3 marks).`,
        citation: primaryCitation,
      },
    ],
    examTip: pack.explanation.examTip,
  };
}
