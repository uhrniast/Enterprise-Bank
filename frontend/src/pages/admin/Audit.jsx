import { useState } from 'react'
import { useQuery } from 'react-query'
import {
  PageHeader,
  DataTable,
  Badge,
  formatDate
} from '../../components/common/UI'
import { auditAPI } from '../../utils/api'

export default function Audit() {

  const [tab, setTab] = useState('audit')

  // Audit Logs
  const {
    data: auditData,
    isLoading: auditLoading,
    error: auditError
  } = useQuery(
    ['auditLogs'],
    () => auditAPI.logs(),
    {
      keepPreviousData: true
    }
  )

  // Login Logs
  const {
    data: loginData,
    isLoading: loginLoading,
    error: loginError
  } = useQuery(
    ['loginLogs'],
    () => auditAPI.loginLogs(),
    {
      keepPreviousData: true
    }
  )

  // Statistics
  const {
    data: statsData
  } = useQuery(
    ['auditStats'],
    () => auditAPI.stats()
  )

  const stats = statsData?.data || {}

  const auditRows = auditData?.data || []
  const loginRows = loginData?.data || []

  const auditColumns = [
    {
      key: 'ACTOR_TYPE',
      label: 'Actor'
    },
    {
      key: 'ACTOR_ID',
      label: 'Actor ID'
    },
    {
      key: 'MODULE',
      label: 'Module'
    },
    {
      key: 'ACTION',
      label: 'Action'
    },
    {
      key: 'LEVEL',
      label: 'Level',
      render: row => <Badge status={row.LEVEL} />
    },
    {
      key: 'CREATED_AT',
      label: 'Date',
      render: row => formatDate(row.CREATED_AT)
    }
  ]

  const loginColumns = [
    {
      key: 'USER_TYPE',
      label: 'User Type'
    },
    {
      key: 'USER_ID',
      label: 'User ID'
    },
    {
      key: 'EMAIL',
      label: 'Email'
    },
    {
      key: 'STATUS',
      label: 'Status',
      render: row => <Badge status={row.STATUS} />
    },
    {
      key: 'IP_ADDRESS',
      label: 'IP Address'
    },
    {
      key: 'CREATED_AT',
      label: 'Login Time',
      render: row => formatDate(row.CREATED_AT)
    }
  ]

  return (
    <div className="animate-fade-in">

      <PageHeader title="Audit & Security Logs" />

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">

        <div className="card p-4">
          <p className="text-gray-500 text-sm">Total Events</p>
          <h2 className="text-2xl font-bold">
            {stats.total_events || 0}
          </h2>
        </div>

        <div className="card p-4">
          <p className="text-gray-500 text-sm">Security Alerts</p>
          <h2 className="text-2xl font-bold text-red-600">
            {stats.security_alerts || 0}
          </h2>
        </div>

        <div className="card p-4">
          <p className="text-gray-500 text-sm">Warnings</p>
          <h2 className="text-2xl font-bold text-yellow-500">
            {stats.warnings || 0}
          </h2>
        </div>

        <div className="card p-4">
          <p className="text-gray-500 text-sm">Info Today</p>
          <h2 className="text-2xl font-bold text-blue-600">
            {stats.cleared_today || 0}
          </h2>
        </div>

        <div className="card p-4">
          <p className="text-gray-500 text-sm">Failed Logins</p>
          <h2 className="text-2xl font-bold text-red-500">
            {stats.failed_logins_today || 0}
          </h2>
        </div>

      </div>

      {/* Tabs */}

      <div className="flex gap-3 mb-5">

        <button
          className={`btn ${tab === 'audit' ? 'btn-primary' : ''}`}
          onClick={() => setTab('audit')}
        >
          Audit Logs
        </button>

        <button
          className={`btn ${tab === 'login' ? 'btn-primary' : ''}`}
          onClick={() => setTab('login')}
        >
          Login Logs
        </button>

      </div>

      {tab === 'audit' && (

        <DataTable
          loading={auditLoading}
          rows={auditRows}
          columns={auditColumns}
          keyField="LOG_ID"
          emptyIcon="📜"
          emptyTitle="No Audit Logs Found"
        />

      )}

      {tab === 'login' && (

        <DataTable
          loading={loginLoading}
          rows={loginRows}
          columns={loginColumns}
          keyField="LOG_ID"
          emptyIcon="🔐"
          emptyTitle="No Login Logs Found"
        />

      )}

      {auditError && (
        <p className="text-red-500 mt-4">
          {auditError.message}
        </p>
      )}

      {loginError && (
        <p className="text-red-500 mt-4">
          {loginError.message}
        </p>
      )}

    </div>
  )
}