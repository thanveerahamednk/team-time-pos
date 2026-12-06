import { describe, expect, it } from 'vitest';
import { createStaffWorkspace, localDay, markEmployeeAttendance, previousWeek } from './employees';

describe('employee attendance', () => {
  it('uses local days and returns seven completed days across year and leap-day boundaries', () => {
    expect(localDay(new Date(2026, 0, 1, 0, 5))).toBe('2026-01-01');
    expect(previousWeek('2026-01-03')).toEqual([
      '2025-12-27',
      '2025-12-28',
      '2025-12-29',
      '2025-12-30',
      '2025-12-31',
      '2026-01-01',
      '2026-01-02',
    ]);
    expect(previousWeek('2024-03-01').at(-1)).toBe('2024-02-29');
  });
  it('seeds previous history while leaving today unmarked', () => {
    const now = new Date(2026, 11, 6, 10);
    const workspace = createStaffWorkspace(now);
    expect(workspace.employees).toHaveLength(10);
    for (const employee of workspace.employees) {
      expect(Object.keys(workspace.attendance[employee.id])).toEqual(previousWeek(localDay(now)));
      expect(workspace.attendance[employee.id][localDay(now)]).toBeUndefined();
      expect(employee).not.toHaveProperty('outlet');
    }
  });
  it('records and corrects one employee without overwriting history or other employees', () => {
    const now = new Date(2026, 11, 6, 23, 59);
    const workspace = createStaffWorkspace(now);
    const [first, second] = workspace.employees;
    const present = markEmployeeAttendance(
      workspace,
      first.id,
      'Present',
      now,
      'manager@example.com',
    );
    expect(workspace.attendance[first.id][localDay(now)]).toBeUndefined();
    expect(present.attendance[second.id]).toEqual(workspace.attendance[second.id]);
    expect(present.attendance[first.id][localDay(now)]).toEqual({
      status: 'Present',
      markedAt: now.toISOString(),
      markedBy: 'manager@example.com',
    });
    const corrected = markEmployeeAttendance(
      present,
      first.id,
      'Absent',
      now,
      'manager@example.com',
    );
    expect(corrected.attendance[first.id][localDay(now)].status).toBe('Absent');
    const tomorrow = new Date(2026, 11, 7, 0, 1);
    expect(corrected.attendance[first.id][localDay(tomorrow)]).toBeUndefined();
    const nextDay = markEmployeeAttendance(
      corrected,
      first.id,
      'Present',
      tomorrow,
      'manager@example.com',
    );
    expect(nextDay.attendance[first.id]['2026-12-06'].status).toBe('Absent');
    expect(nextDay.attendance[first.id]['2026-12-07'].status).toBe('Present');
    expect(Object.keys(nextDay.attendance[first.id])).toHaveLength(9);
  });
  it('rejects attendance for unknown employees', () => {
    expect(() =>
      markEmployeeAttendance(createStaffWorkspace(), 'missing', 'Present', new Date(), 'Manager'),
    ).toThrow('Employee not found');
  });
});
