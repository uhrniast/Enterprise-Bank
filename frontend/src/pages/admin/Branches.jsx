import { useQuery } from 'react-query'
import { PageHeader, DataTable, Badge, formatINR } from '../../components/common/UI'
import { branchesAPI } from '../../utils/api'

export default function Branches() {

  const {
    data,
    isLoading,
    error
  } = useQuery('branches', () => branchesAPI.getAll())

  console.log("Loading:", isLoading)
  console.log("Data:", data)
  console.log("Error:", error)

  const branches = data?.data || []

  const columns = [
    {
      key: 'BRANCH_NAME',
      label: 'Branch'
    },
    {
      key: 'IFSC',
      label: 'IFSC'
    },
    {
      key: 'STATE_NAME',
      label: 'State'
    },
    {
      key: 'manager_name',
      label: 'Manager'
    },
    {
      key: 'customer_count',
      label: 'Customers'
    },
    {
      key: 'total_balance',
      label: 'Balance',
      render: (row) => formatINR(row.total_balance)
    },
    {
      key: 'STATUS',
      label: 'Status',
      render: (row) => <Badge status={row.STATUS} />
    }
  ]

  if (error) {
    return (
      <div className="p-6">
        <PageHeader title="Branches" />
        <div className="text-red-600 text-lg">
          Error: {error.message}
        </div>
      </div>
    )
  }

  return (
    <div className="animate-fade-in">

      <PageHeader
        title="Branches"
        subtitle={`Total Branches: ${branches.length}`}
      />

      <DataTable
        loading={isLoading}
        rows={branches}
        columns={columns}
        keyField="BRANCH_ID"
        emptyIcon="🏢"
        emptyTitle="No Branches Found"
        emptyDesc="There are no branches in the database."
      />

    </div>
  )
}