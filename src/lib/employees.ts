import { Preferences } from '@capacitor/preferences';
import { z } from 'zod';

export const staffStorageKey = 'teatime-employees-v1';
export const employeeRoles = [
  'Head Tea Master',
  'Store Manager',
  'Barista & Cashier',
  'Shift Supervisor',
  'Kitchen Chef',
];
export const employeeShifts = [
  'Morning (06:00 - 15:00)',
  'Evening (15:00 - 00:00)',
  'Night (00:00 - 08:00)',
  'Split shift',
];
export const employeeSchema = z.object({
  id: z.string(),
  name: z.string().trim().min(2, 'Enter the employee’s full name.').max(80),
  role: z.string().min(1),
  shift: z.string().min(1),
  phone: z.string().max(30),
  email: z.email('Enter a valid email address.'),
  joinedAt: z.iso.date(),
  duty: z.enum(['On duty', 'On leave']),
  image: z.string(),
});
const attendanceEntrySchema = z.object({
  status: z.enum(['Present', 'Absent']),
  markedAt: z.iso.datetime(),
  markedBy: z.string(),
});
const staffSchema = z.object({
  employees: z.array(employeeSchema),
  attendance: z.record(z.string(), z.record(z.string(), attendanceEntrySchema)),
});
export type Employee = z.infer<typeof employeeSchema>;
export type AttendanceStatus = z.infer<typeof attendanceEntrySchema>['status'];
export type StaffWorkspace = z.infer<typeof staffSchema>;

export function localDay(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

// Local noon avoids UTC date shifts and daylight-saving boundaries.
export function previousWeek(today: string) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${today}T12:00:00`);
    date.setDate(date.getDate() - (7 - index));
    return localDay(date);
  });
}

export function createStaffWorkspace(now = new Date()): StaffWorkspace {
  const names = [
    'Mohammed Ashraf',
    'Rashid Ali',
    'Fahad Qasim',
    'Nizamuddin Khan',
    'Jithin Varghese',
    'Ammar Qasimi',
    'Sultan Dhaheri',
    'Bilal Farooqi',
    'Hamza Varma',
    'Salim Pathan',
  ];
  const employees: Employee[] = names.map((name, index) => ({
    id: `TT-EMP-${104 + index * 7}`,
    name,
    role: employeeRoles[index % employeeRoles.length],
    shift: employeeShifts[index % employeeShifts.length],
    phone: `+91 90000 ${String(101 + index).padStart(5, '0')}`,
    email: `${name.toLowerCase().replaceAll(' ', '.')}@example.com`,
    joinedAt: `${2020 + (index % 5)}-${String(1 + (index % 12)).padStart(2, '0')}-15`,
    duty: index === 8 ? 'On leave' : 'On duty',
    image: `/images/employees/employee-${String(index + 1).padStart(2, '0')}.jpg`,
  }));
  const history = previousWeek(localDay(now));
  const attendance: StaffWorkspace['attendance'] = {};
  employees.forEach((employee, employeeIndex) => {
    attendance[employee.id] = Object.fromEntries(
      history.map((day, dayIndex) => [
        day,
        {
          status: (employeeIndex + dayIndex) % 7 === 0 ? 'Absent' : 'Present',
          markedAt: new Date(`${day}T09:00:00`).toISOString(),
          markedBy: 'Manager',
        },
      ]),
    );
  });
  return { employees, attendance };
}

export function markEmployeeAttendance(
  workspace: StaffWorkspace,
  employeeId: string,
  status: AttendanceStatus,
  now: Date,
  markedBy: string,
): StaffWorkspace {
  if (!workspace.employees.some((employee) => employee.id === employeeId)) {
    throw new Error('Employee not found.');
  }
  return {
    ...workspace,
    attendance: {
      ...workspace.attendance,
      [employeeId]: {
        ...workspace.attendance[employeeId],
        [localDay(now)]: { status, markedAt: now.toISOString(), markedBy },
      },
    },
  };
}

export async function loadStaffWorkspace(): Promise<StaffWorkspace> {
  const { value } = await Preferences.get({ key: staffStorageKey });
  if (value) return staffSchema.parse(JSON.parse(value));
  const workspace = createStaffWorkspace();
  await saveStaffWorkspace(workspace);
  return workspace;
}
export async function saveStaffWorkspace(workspace: StaffWorkspace) {
  await Preferences.set({ key: staffStorageKey, value: JSON.stringify(workspace) });
}
