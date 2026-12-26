/* Taken from the demo round: 40 students, 12 examiners, 4 rooms, solved on 26 Dec 2026. */

export const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

export interface Goal {
  name: string;
  says: string;
  /** Vivas in each of the ten half-hour slots, day by day. */
  days: Array<string>;
  perExaminer: string;
  visits: number;
  lastViva: string;
}

export const GOALS: Array<Goal> = [
  {
    name: 'Fairest',
    says: 'Every examiner takes about the same number of vivas.',
    days: ['0032110110', '2112121011', '0111110020', '0102011001', '1111000000'],
    perExaminer: '6 or 7',
    visits: 44,
    lastViva: 'Friday',
  },
  {
    name: 'Fewest days in',
    says: 'Examiners come in on fewer days, but a few of them take most of the vivas.',
    days: ['1101010100', '2111111111', '1110112011', '0101110111', '1110111000'],
    perExaminer: '0 to 22',
    visits: 17,
    lastViva: 'Friday',
  },
  {
    name: 'Finish earliest',
    says: 'All four rooms are used at once, and the last viva is on Tuesday.',
    days: ['4444441000', '4441000000', '0000000000', '0000000000', '0000000000'],
    perExaminer: '6 or 7',
    visits: 24,
    lastViva: 'Tuesday',
  },
];

export interface ExampleViva {
  student: string;
  day: 0 | 1;
  row: number;
  detail: string;
  was?: string;
}

export const REPAIR_TIMES = ['10:00', '10:30', '11:00', '11:30'];

export const BEFORE: Array<ExampleViva> = [
  { student: 'Diya Nair', day: 0, row: 1, detail: 'R01, Borah, Subramanian' },
  { student: 'Tanvi Deshpande', day: 0, row: 2, detail: 'R01, Nair, Kulkarni' },
  { student: 'Karthik Reddy', day: 0, row: 3, detail: 'R01, Nair, Joshi' },
  { student: 'Tushar Jadhav', day: 0, row: 3, detail: 'R02, Rao, Deshmukh' },
  { student: 'Ishita Banerjee', day: 1, row: 0, detail: 'R01, Chatterjee, Siddiqui' },
  { student: 'Simran Gill', day: 1, row: 0, detail: 'R02, Nair, Kaur' },
  { student: 'Rohan Kulkarni', day: 1, row: 1, detail: 'R01, Siddiqui, Subramanian' },
  { student: 'Aisha Ansari', day: 1, row: 1, detail: 'R02, Kulkarni, Kaur' },
  { student: 'Aarav Sharma', day: 1, row: 2, detail: 'R01, Kaur, Iyer' },
  { student: 'Ritu Das', day: 1, row: 2, detail: 'R02, Deshmukh, Menon' },
  { student: 'Nandini Venkataraman', day: 1, row: 2, detail: 'R03, Nair, Kulkarni' },
  { student: 'Raghavendra Shenoy', day: 1, row: 3, detail: 'R01, Kaur, Menon' },
];

const CHANGES: Record<string, Omit<ExampleViva, 'student'>> = {
  'Simran Gill': { day: 0, row: 1, detail: 'R02, Kulkarni, Kaur', was: 'was Tue, 10:00' },
  'Aisha Ansari': { day: 0, row: 3, detail: 'R03, Kaur, Iyer', was: 'was Tue, 10:30' },
  'Aarav Sharma': { day: 1, row: 2, detail: 'R01, Chatterjee, Rao', was: 'was Kaur, Iyer' },
  'Raghavendra Shenoy': { day: 1, row: 3, detail: 'R01, Kulkarni, Menon', was: 'was Kaur, Menon' },
};

export const AFTER = BEFORE.map((viva) => ({ ...viva, ...CHANGES[viva.student] }));

export const TUESDAY = BEFORE.filter((viva) => viva.day === 1);

/** Three of the forty rows, as they are in the demo's students.csv. */
export const STUDENT_ROWS = [
  'code,name,subject,guide_code',
  '23CS001,Aarav Sharma,Databases,EX01',
  '23CS003,Rohan Kulkarni,Computer Networks,EX03',
  '23CS004,Ishita Banerjee,Operating Systems,EX04',
];

/** Rohan Kulkarni's answers, Monday to Friday, at each of REPAIR_TIMES. */
export const ROHAN_IS_FREE = ['01010', '11010', '10000', '11110'];

export const REASONS = [
  {
    name: 'No free times yet',
    message: 'Akash Pandey hasn’t entered any availability.',
    next: 'Send the private link again, or add the free times yourself.',
  },
  {
    name: 'No suitable examiner',
    message: 'No examiner covers Computer Graphics.',
    next: 'Add the subject to an examiner, or turn off the subject rule for this round.',
  },
  {
    name: 'No shared free time',
    message: 'Two suitable examiners are never free when Sonal Bhardwaj is.',
    next: 'Ask an examiner for one more slot. If one time nearly works, the board marks it.',
  },
  {
    name: 'No room',
    message: 'Examiners are free on Wed 30 Dec, 12:00, but no room is open then.',
    next: 'Open another room for that half hour.',
  },
  {
    name: 'Daily limit reached',
    message: 'Suitable examiners are free on Tuesday, but Rao and Menon have reached the limit of 4.',
    next: 'Raise the limit for one examiner, or add a day to the round.',
  },
];
