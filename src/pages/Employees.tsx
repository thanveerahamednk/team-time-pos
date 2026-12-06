import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BriefcaseBusiness,
  CalendarDays,
  Check,
  Clock3,
  IdCard,
  LayoutGrid,
  List,
  Mail,
  Phone,
  Plus,
  UsersRound,
  X,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Dialog } from '../components/ui/dialog';
import { EmptyState, SearchField } from '../components/common/Workspace';
import { FilterMenu } from '../components/common/Filters';
import { DataTable, type DataColumn } from '../components/table/DataTable';
import { useStore } from '../store';
import {
  employeeRoles,
  employeeSchema,
  employeeShifts,
  loadStaffWorkspace,
  localDay,
  markEmployeeAttendance,
  previousWeek,
  saveStaffWorkspace,
  type AttendanceStatus,
  type Employee,
  type StaffWorkspace,
} from '../lib/employees';
import '../employees.css';

const shortDate = (day: string) =>
  new Date(`${day}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const longDate = (day: string) =>
  new Date(`${day}T12:00:00`).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
const staffQueryKey = ['employees'];

function EmployeePhoto({ employee }: { employee: Employee }) {
  return (
    <img
      className="employee-photo"
      src={employee.image}
      alt={`${employee.name} portrait`}
      loading="lazy"
      onError={(event) => {
        if (!event.currentTarget.src.endsWith('/images/avatar.svg'))
          event.currentTarget.src = '/images/avatar.svg';
      }}
    />
  );
}

function AttendanceBadge({ status }: { status?: AttendanceStatus }) {
  return (
    <span className={`staff-status staff-status-${status?.toLowerCase() || 'unmarked'}`}>
      {status || 'Not marked'}
    </span>
  );
}

export function Employees() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'attendance' ? 'attendance' : 'employees';
  const [view, setView] = useState<'table' | 'cards'>('table');
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('All roles');
  const [attendanceFilter, setAttendanceFilter] = useState('All attendance');
  const [duty, setDuty] = useState('All statuses');
  const [today, setToday] = useState(() => localDay());
  const [adding, setAdding] = useState(false);
  const [formError, setFormError] = useState('');
  const [details, setDetails] = useState<Employee | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const session = useStore((s) => s.session);
  const notify = useStore((s) => s.notify);
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: staffQueryKey,
    queryFn: loadStaffWorkspace,
    staleTime: 30000,
  });
  const update = useMutation({
    scope: { id: 'employees-write' },
    mutationFn: async (change: (current: StaffWorkspace) => StaffWorkspace) => {
      const current = await loadStaffWorkspace();
      const next = change(current);
      await saveStaffWorkspace(next);
      return next;
    },
    onSuccess: (data) => queryClient.setQueryData(staffQueryKey, data),
    onError: () => notify('Could not save employee changes. Please try again.'),
  });

  useEffect(() => {
    const updateDay = () => setToday(localDay());
    const timer = window.setInterval(updateDay, 1000);
    window.addEventListener('focus', updateDay);
    document.addEventListener('visibilitychange', updateDay);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', updateDay);
      document.removeEventListener('visibilitychange', updateDay);
    };
  }, []);

  function changeTab(value: string) {
    setParams(value === 'attendance' ? { tab: 'attendance' } : {});
  }
  function tabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : 1 - index;
    changeTab(next === 0 ? 'employees' : 'attendance');
    tabRefs.current[next]?.focus();
  }

  const data = query.data;
  const employees = data?.employees || [];
  const statusFor = (employeeId: string) => data?.attendance[employeeId]?.[today]?.status;
  const week = previousWeek(today);
  const present = employees.filter((employee) => statusFor(employee.id) === 'Present').length;
  const absent = employees.filter((employee) => statusFor(employee.id) === 'Absent').length;
  const rows = employees.filter((employee) => {
    const matchesSearch = Object.values(employee)
      .join(' ')
      .toLowerCase()
      .includes(search.trim().toLowerCase());
    return (
      matchesSearch &&
      (role === 'All roles' || role === employee.role) &&
      (tab === 'employees'
        ? duty === 'All statuses' || duty === employee.duty
        : attendanceFilter === 'All attendance' ||
          attendanceFilter === (statusFor(employee.id) || 'Not marked'))
    );
  });

  async function mark(employee: Employee, status: AttendanceStatus) {
    if (update.isPending) return;
    const now = new Date();
    if (localDay(now) !== today) {
      setToday(localDay(now));
      notify('A new day has started. Please mark attendance for today.');
      return;
    }
    try {
      await update.mutateAsync((current) =>
        markEmployeeAttendance(current, employee.id, status, now, session?.email || 'Manager'),
      );
      notify(`${employee.name} marked ${status.toLowerCase()} for today.`);
    } catch {
      /* The shared save error keeps the previous status visible. */
    }
  }

  function attendanceActions(employee: Employee) {
    const status = statusFor(employee.id);
    return (
      <div
        className="staff-mark-actions"
        role="group"
        aria-label={`Today's attendance for ${employee.name}`}
      >
        <button
          className={status === 'Present' ? 'selected-present' : ''}
          aria-label={`Mark ${employee.name} present`}
          aria-pressed={status === 'Present'}
          disabled={update.isPending || status === 'Present'}
          onClick={() => void mark(employee, 'Present')}
        >
          <Check size={13} aria-hidden="true" />
          Present
        </button>
        <button
          className={status === 'Absent' ? 'selected-absent' : ''}
          aria-label={`Mark ${employee.name} absent`}
          aria-pressed={status === 'Absent'}
          disabled={update.isPending || status === 'Absent'}
          onClick={() => void mark(employee, 'Absent')}
        >
          <X size={13} aria-hidden="true" />
          Absent
        </button>
      </div>
    );
  }

  async function addEmployee(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (update.isPending) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const parsed = employeeSchema.safeParse({
      ...fields,
      id: 'new',
      image: '/images/employees/employee-01.jpg',
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Check the employee details.');
      return;
    }
    if (parsed.data.joinedAt > localDay()) {
      setFormError('Joining date cannot be in the future.');
      return;
    }
    if (
      employees.some((employee) => employee.email.toLowerCase() === parsed.data.email.toLowerCase())
    ) {
      setFormError('An employee with this email already exists.');
      return;
    }
    try {
      await update.mutateAsync((current) => {
        if (
          current.employees.some(
            (employee) => employee.email.toLowerCase() === parsed.data.email.toLowerCase(),
          )
        )
          throw new Error('Duplicate email.');
        const number =
          Math.max(
            100,
            ...current.employees.map((employee) => Number(employee.id.split('-').at(-1)) || 100),
          ) + 1;
        const employee = {
          ...parsed.data,
          id: `TT-EMP-${number}`,
          image: `/images/employees/employee-${String((current.employees.length % 10) + 1).padStart(2, '0')}.jpg`,
        };
        return { ...current, employees: [...current.employees, employee] };
      });
      setAdding(false);
      notify(`${parsed.data.name} added to employees.`);
    } catch {
      /* The dialog stays open so the user can retry. */
    }
  }

  const filterFields = [
    {
      key: 'role',
      label: 'Role',
      value: role,
      onChange: setRole,
      options: ['All roles', ...employeeRoles],
    },
    tab === 'employees'
      ? {
          key: 'duty',
          label: 'Employee status',
          value: duty,
          onChange: setDuty,
          options: ['All statuses', 'On duty', 'On leave'],
        }
      : {
          key: 'attendance',
          label: 'Today’s attendance',
          value: attendanceFilter,
          onChange: setAttendanceFilter,
          options: ['All attendance', 'Present', 'Absent', 'Not marked'],
        },
  ];
  const filters = (
    <FilterMenu
      fields={filterFields}
      active={
        role !== 'All roles' ||
        (tab === 'employees' ? duty !== 'All statuses' : attendanceFilter !== 'All attendance')
      }
      onReset={() => {
        setRole('All roles');
        setDuty('All statuses');
        setAttendanceFilter('All attendance');
      }}
    />
  );
  const viewToggle = (
    <div className="employee-view-toggle" role="group" aria-label="Employee view">
      <button
        aria-label="Table view"
        aria-pressed={view === 'table'}
        onClick={() => setView('table')}
      >
        <List size={15} />
      </button>
      <button
        aria-label="Card view"
        aria-pressed={view === 'cards'}
        onClick={() => setView('cards')}
      >
        <LayoutGrid size={15} />
      </button>
    </div>
  );
  const newEmployee = (
    <Button
      className="new-employee-button"
      onClick={() => {
        setFormError('');
        setAdding(true);
      }}
    >
      <Plus size={15} />
      New Employee
    </Button>
  );
  const photoColumn: DataColumn<Employee> = {
    id: 'photo',
    header: 'Photo',
    size: 68,
    minSize: 60,
    enableSorting: false,
    enableHiding: false,
    cell: ({ row }) => <EmployeePhoto employee={row.original} />,
  };
  const identityColumn: DataColumn<Employee> = {
    accessorKey: 'name',
    header: 'Employee',
    size: 200,
    minSize: 160,
    cell: ({ row }) => (
      <button className="employee-name" onClick={() => setDetails(row.original)}>
        <strong>{row.original.name}</strong>
        <span>{row.original.id}</span>
      </button>
    ),
  };
  const statusColumn: DataColumn<Employee> = {
    id: 'today',
    header: 'Today',
    accessorFn: (employee) => statusFor(employee.id) || 'Not marked',
    size: 110,
    cell: ({ row }) => <AttendanceBadge status={statusFor(row.original.id)} />,
  };
  const actionsColumn: DataColumn<Employee> = {
    id: 'mark',
    header: 'Mark today',
    size: 180,
    minSize: 176,
    enableSorting: false,
    enableHiding: false,
    cell: ({ row }) => attendanceActions(row.original),
  };
  const directoryColumns: DataColumn<Employee>[] = [
    photoColumn,
    identityColumn,
    { accessorKey: 'role', header: 'Role', size: 160 },
    { accessorKey: 'shift', header: 'Shift', size: 190 },
    {
      accessorKey: 'duty',
      header: 'Status',
      size: 100,
      cell: ({ row }) => (
        <span className={`employee-duty ${row.original.duty === 'On leave' ? 'on-leave' : ''}`}>
          {row.original.duty}
        </span>
      ),
    },
    statusColumn,
    actionsColumn,
  ];
  const attendanceColumns: DataColumn<Employee>[] = [
    photoColumn,
    identityColumn,
    statusColumn,
    actionsColumn,
    ...week.map((day): DataColumn<Employee> => ({
      id: `day-${day}`,
      accessorFn: (employee) => data?.attendance[employee.id]?.[day]?.status || 'Not marked',
      header: `${new Date(`${day}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short' })} ${shortDate(day)}`,
      size: 92,
      minSize: 82,
      enableSorting: false,
      meta: { align: 'center' },
      cell: ({ row }) => {
        const record = data?.attendance[row.original.id]?.[day];
        return (
          <span
            className={`attendance-history-dot history-${record?.status.toLowerCase() || 'unmarked'}`}
            aria-label={`${row.original.name}, ${longDate(day)}: ${record?.status || 'Not marked'}`}
            title={
              record
                ? `${record.status} · ${new Date(record.markedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
                : 'No attendance recorded'
            }
          >
            {record?.status === 'Present' ? 'P' : record?.status === 'Absent' ? 'A' : '—'}
          </span>
        );
      },
    })),
  ];

  return (
    <div className="employees-workspace">
      <h1 className="sr-only">Employees</h1>
      <div className="staff-page-top">
        <div className="employee-tabs" role="tablist" aria-label="Employee workspace">
          {(['employees', 'attendance'] as const).map((value, index) => (
            <button
              key={value}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              id={`${value}-tab`}
              role="tab"
              aria-selected={tab === value}
              aria-controls={`${value}-panel`}
              tabIndex={tab === value ? 0 : -1}
              onClick={() => changeTab(value)}
              onKeyDown={(event) => tabKeyDown(event, index)}
            >
              {value === 'employees' ? 'Employees' : 'Attendance'}
            </button>
          ))}
        </div>
      </div>
      {query.isPending ? (
        <div className="loading-workspace">Loading employees…</div>
      ) : query.isError ? (
        <div className="panel staff-error">
          <EmptyState
            icon={UsersRound}
            title="Could not load employees"
            description="Check device storage and try again."
          >
            <Button variant="outline" onClick={() => void query.refetch()}>
              Try again
            </Button>
          </EmptyState>
        </div>
      ) : (
        <div id={`${tab}-panel`} role="tabpanel" aria-labelledby={`${tab}-tab`}>
          {tab === 'attendance' && (
            <div className="staff-attendance-summary">
              <div className="staff-attendance-date">
                <CalendarDays size={17} />
                <div>
                  <strong>Today’s attendance</strong>
                  <time dateTime={today}>{longDate(today)}</time>
                </div>
              </div>
              <div className="staff-attendance-counts">
                <span>
                  <i className="staff-dot present-dot" />
                  Present <strong>{present}</strong>
                </span>
                <span>
                  <i className="staff-dot absent-dot" />
                  Absent <strong>{absent}</strong>
                </span>
                <span>
                  <i className="staff-dot unmarked-dot" />
                  Not marked <strong>{employees.length - present - absent}</strong>
                </span>
              </div>
            </div>
          )}
          {tab === 'employees' && view === 'cards' ? (
            <section className="panel employee-cards-panel" aria-label="Employee cards">
              <div className="employee-cards-toolbar">
                <SearchField
                  value={search}
                  onChange={setSearch}
                  label="Search employees"
                  placeholder="Search all columns…"
                />
                {filters}
                <div className="employee-cards-actions">
                  {viewToggle}
                  {newEmployee}
                </div>
              </div>
              <div className="employee-card-grid">
                {rows.map((employee) => (
                  <article className="employee-card" key={employee.id} aria-label={employee.name}>
                    <span
                      className={`employee-duty ${employee.duty === 'On leave' ? 'on-leave' : ''}`}
                    >
                      {employee.duty}
                    </span>
                    <div className="employee-card-identity">
                      <EmployeePhoto employee={employee} />
                      <div>
                        <strong>{employee.name}</strong>
                        <span>{employee.role}</span>
                      </div>
                    </div>
                    <div className="employee-card-facts">
                      <span>
                        <IdCard size={13} />
                        {employee.id}
                      </span>
                      <span>
                        <BriefcaseBusiness size={13} />
                        {employee.role}
                      </span>
                      <span>
                        <Clock3 size={13} />
                        {employee.shift}
                      </span>
                      <span>
                        <Phone size={13} />
                        {employee.phone}
                      </span>
                    </div>
                    <span className="employee-joined">Joined {longDate(employee.joinedAt)}</span>
                    <div className="employee-card-attendance">
                      <span>Today</span>
                      <AttendanceBadge status={statusFor(employee.id)} />
                    </div>
                    {attendanceActions(employee)}
                    <button className="employee-details-link" onClick={() => setDetails(employee)}>
                      View details
                    </button>
                  </article>
                ))}
              </div>
              {!rows.length && (
                <EmptyState
                  icon={UsersRound}
                  title="No matching employees"
                  description="Try another search or reset the filters."
                />
              )}
              <div className="employee-card-count">
                {rows.length} of {employees.length} employees
              </div>
            </section>
          ) : (
            <section className="panel listing-panel staff-listing-panel">
              {tab === 'attendance' && (
                <div className="staff-history-heading">
                  <span>
                    Last 7 days{' '}
                    <strong>
                      {shortDate(week[0])} – {shortDate(week[6])}
                    </strong>
                  </span>
                  <span>
                    <i className="staff-dot present-dot" />P · Present{' '}
                    <i className="staff-dot absent-dot" />A · Absent <span>— · Not marked</span>
                  </span>
                </div>
              )}
              <DataTable
                key={tab}
                id={tab === 'attendance' ? 'employee-attendance' : 'employees'}
                label={tab === 'attendance' ? 'Employee attendance' : 'Employees'}
                data={rows}
                columns={tab === 'attendance' ? attendanceColumns : directoryColumns}
                getRowId={(employee) => employee.id}
                search={{
                  value: search,
                  onChange: setSearch,
                  label: 'Search employees',
                  placeholder: 'Search all columns…',
                }}
                filters={filters}
                actions={
                  tab === 'employees' ? (
                    <>
                      {viewToggle}
                      {newEmployee}
                    </>
                  ) : undefined
                }
                emptyMessage={
                  <EmptyState
                    icon={UsersRound}
                    title="No matching employees"
                    description="Try another search or reset the filters."
                  />
                }
              />
            </section>
          )}
        </div>
      )}
      <Dialog
        open={adding}
        onOpenChange={setAdding}
        title="New employee"
        description="Add a team member to your restaurant."
      >
        <form className="employee-form" onSubmit={(event) => void addEmployee(event)}>
          <div className="field">
            <label htmlFor="employee-name">Full name *</label>
            <input id="employee-name" name="name" required maxLength={80} autoComplete="name" />
          </div>
          <div className="field">
            <label htmlFor="employee-email">Email *</label>
            <input id="employee-email" name="email" type="email" required autoComplete="email" />
          </div>
          <div className="employee-form-grid">
            <div className="field">
              <label htmlFor="employee-role">Role</label>
              <select id="employee-role" name="role">
                {employeeRoles.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="employee-shift">Shift</label>
              <select id="employee-shift" name="shift">
                {employeeShifts.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="employee-duty">Status</label>
              <select id="employee-duty" name="duty">
                <option>On duty</option>
                <option>On leave</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="employee-phone">Phone</label>
              <input
                id="employee-phone"
                name="phone"
                type="tel"
                maxLength={30}
                autoComplete="tel"
              />
            </div>
            <div className="field">
              <label htmlFor="employee-joined">Joined on</label>
              <input
                id="employee-joined"
                name="joinedAt"
                type="date"
                required
                defaultValue={today}
                max={today}
              />
            </div>
          </div>
          {formError && (
            <p className="form-error" role="alert">
              {formError}
            </p>
          )}
          <Button className="w-full" type="submit" disabled={update.isPending}>
            {update.isPending ? 'Saving…' : 'Add employee'}
          </Button>
        </form>
      </Dialog>
      <Dialog
        open={!!details}
        onOpenChange={(open) => {
          if (!open) setDetails(null);
        }}
        title={details?.name || 'Employee details'}
        description="Employee profile and today’s attendance."
      >
        {details && (
          <div className="employee-profile">
            <div className="employee-profile-heading">
              <EmployeePhoto employee={details} />
              <div>
                <strong>{details.name}</strong>
                <span>{details.id}</span>
              </div>
              <span className={`employee-duty ${details.duty === 'On leave' ? 'on-leave' : ''}`}>
                {details.duty}
              </span>
            </div>
            <dl>
              <div>
                <dt>Role</dt>
                <dd>{details.role}</dd>
              </div>
              <div>
                <dt>Shift</dt>
                <dd>{details.shift}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>
                  <Mail size={13} />
                  {details.email}
                </dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{details.phone || 'Not specified'}</dd>
              </div>
              <div>
                <dt>Joined</dt>
                <dd>{longDate(details.joinedAt)}</dd>
              </div>
              <div>
                <dt>Today</dt>
                <dd>
                  <AttendanceBadge status={statusFor(details.id)} />
                </dd>
              </div>
            </dl>
            {attendanceActions(details)}
          </div>
        )}
      </Dialog>
    </div>
  );
}
