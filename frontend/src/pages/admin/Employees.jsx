import { useQuery } from 'react-query'
import { PageHeader, DataTable, Badge, formatDate } from '../../components/common/UI'
import { employeesAPI } from '../../utils/api'

export default function Employees() {

  const {
    data,
    isLoading,
    error
  } = useQuery('employees', employeesAPI.getAll)

  const employees = data?.data || []

  const columns = [
    {
      key: 'EMP_ID',
      label: 'Employee ID'
    },
    {
      key: 'NAME',
      label: 'Name'
    },
    {
      key: 'EMAIL',
      label: 'Email'
    },
    {
      key: 'PHONE',
      label: 'Phone'
    },
    {
      key: 'ROLE',
      label: 'Role'
    },
    {
      key: 'BRANCH_NAME',
      label: 'Branch'
    },
    {
      key: 'STATUS',
      label: 'Status',
      render: row => <Badge status={row.STATUS} />
    },
    {
      key: 'JOIN_DATE',
      label: 'Joined',
      render: row => formatDate(row.JOIN_DATE)
    }
  ]

  return (
    <div className="animate-fade-in">

      <PageHeader title="Employees" />

      <DataTable
        loading={isLoading}
        rows={employees}
        columns={columns}
        keyField="EMP_ID"
        emptyIcon="👨‍💼"
        emptyTitle="No employees found"
      />

      {error && (
        <div className="mt-4 text-red-500">
          {error.message}
        </div>
      )}

    </div>
  )
}