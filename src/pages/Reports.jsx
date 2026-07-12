import { useState, useEffect } from 'react'
import supabase from '../lib/supabase'
import toast from 'react-hot-toast'
import { format, parseISO, startOfMonth, endOfMonth, subMonths, isWithinInterval } from 'date-fns'
import './Reports.css'

export default function Reports() {
  const [loading, setLoading] = useState(false)
  const [reportType, setReportType] = useState('inventory')
  const [dateRange, setDateRange] = useState({
    start: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
    end: format(endOfMonth(new Date()), 'yyyy-MM-dd'),
  })
  const [reportData, setReportData] = useState(null)

  const generateReport = async () => {
    setLoading(true)
    try {
      let data = null

      switch (reportType) {
        case 'inventory':
          data = await generateInventoryReport()
          break
        case 'low-stock':
          data = await generateLowStockReport()
          break
        case 'sales':
          data = await generateSalesReport()
          break
        case 'purchases':
          data = await generatePurchaseReport()
          break
        default:
          break
      }

      setReportData(data)
    } catch (error) {
      console.error('Error generating report:', error)
      toast.error('Failed to generate report')
    } finally {
      setLoading(false)
    }
  }

  const generateInventoryReport = async () => {
    const { data: products, error } = await supabase
      .from('products')
      .select('*, categories(name), suppliers(name)')
      .order('name')

    if (error) throw error

    const totalValue = products?.reduce((sum, p) => sum + (p.quantity * p.cost_price), 0) || 0
    const totalItems = products?.reduce((sum, p) => sum + p.quantity, 0) || 0

    return {
      title: 'Inventory Report',
      summary: {
        'Total Products': products?.length || 0,
        'Total Items in Stock': totalItems,
        'Total Inventory Value': `$${totalValue.toFixed(2)}`,
      },
      headers: ['Product', 'SKU', 'Category', 'Supplier', 'Quantity', 'Cost', 'Value', 'Status'],
      rows: products?.map(p => [
        p.name,
        p.sku,
        p.categories?.name || '-',
        p.suppliers?.name || '-',
        p.quantity,
        `$${p.cost_price?.toFixed(2) || '0.00'}`,
        `$${(p.quantity * (p.cost_price || 0)).toFixed(2)}`,
        p.quantity <= p.reorder_level ? 'Low Stock' : 'In Stock',
      ]) || [],
    }
  }

  const generateLowStockReport = async () => {
    const { data: products, error } = await supabase
      .from('products')
      .select('*, categories(name), suppliers(name)')
      .eq('is_low_stock', true)
      .order('quantity')

    if (error) throw error

    return {
      title: 'Low Stock Report',
      summary: {
        'Low Stock Items': products?.length || 0,
        'Generated': format(new Date(), 'MMM d, yyyy h:mm a'),
      },
      headers: ['Product', 'SKU', 'Category', 'Current Stock', 'Reorder Level', 'Shortage', 'Supplier'],
      rows: products?.map(p => [
        p.name,
        p.sku,
        p.categories?.name || '-',
        p.quantity,
        p.reorder_level,
        Math.max(0, p.reorder_level - p.quantity),
        p.suppliers?.name || '-',
      ]) || [],
    }
  }

  const generateSalesReport = async () => {
    const startDate = parseISO(dateRange.start)
    const endDate = parseISO(dateRange.end)

    const { data: orders, error } = await supabase
      .from('purchase_orders')
      .select('*, suppliers(name)')
      .in('status', ['delivered', 'processing'])

    if (error) throw error

    const filteredOrders = orders?.filter(o => {
      const orderDate = parseISO(o.created_at)
      return isWithinInterval(orderDate, { start: startDate, end: endDate })
    }) || []

    const totalRevenue = filteredOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0)

    return {
      title: 'Sales Report',
      summary: {
        'Period': `${dateRange.start} to ${dateRange.end}`,
        'Total Orders': filteredOrders.length,
        'Total Revenue': `$${totalRevenue.toFixed(2)}`,
      },
      headers: ['Order #', 'Date', 'Supplier', 'Status', 'Amount'],
      rows: filteredOrders.map(o => [
        o.order_number,
        format(parseISO(o.created_at), 'MMM d, yyyy'),
        o.suppliers?.name || '-',
        o.status,
        `$${o.total_amount?.toFixed(2) || '0.00'}`,
      ]),
    }
  }

  const generatePurchaseReport = async () => {
    const startDate = parseISO(dateRange.start)
    const endDate = parseISO(dateRange.end)

    const { data: orders, error } = await supabase
      .from('purchase_orders')
      .select('*, suppliers(name), profiles!purchase_orders_user_id_fkey(full_name)')
      .order('created_at', { ascending: false })

    if (error) throw error

    const filteredOrders = orders?.filter(o => {
      const orderDate = parseISO(o.created_at)
      return isWithinInterval(orderDate, { start: startDate, end: endDate })
    }) || []

    const totalAmount = filteredOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0)

    return {
      title: 'Purchase Report',
      summary: {
        'Period': `${dateRange.start} to ${dateRange.end}`,
        'Total Orders': filteredOrders.length,
        'Total Amount': `$${totalAmount.toFixed(2)}`,
      },
      headers: ['Order #', 'Date', 'Supplier', 'Status', 'Created By', 'Amount'],
      rows: filteredOrders.map(o => [
        o.order_number,
        format(parseISO(o.created_at), 'MMM d, yyyy'),
        o.suppliers?.name || '-',
        o.status,
        o.profiles?.full_name || '-',
        `$${o.total_amount?.toFixed(2) || '0.00'}`,
      ]),
    }
  }

  const exportCSV = () => {
    if (!reportData) return

    const csv = [
      reportData.title,
      '',
      ...Object.entries(reportData.summary).map(([key, value]) => `${key},${value}`),
      '',
      reportData.headers.join(','),
      ...reportData.rows.map(row => row.join(',')),
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = window.document.createElement('a')
    a.href = url
    a.download = `${reportType}-report-${format(new Date(), 'yyyy-MM-dd')}.csv`
    a.click()
    window.URL.revokeObjectURL(url)

    toast.success('Report exported as CSV')
  }

  const exportPDF = () => {
    if (!reportData) return

    // Simple print-based PDF export
    const printWindow = window.open('', '_blank')
    printWindow.document.write(`
      <html>
        <head>
          <title>${reportData.title}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h1 { color: #333; }
            .summary { margin: 20px 0; padding: 10px; background: #f5f5f5; }
            .summary p { margin: 5px 0; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
            th { background: #333; color: white; }
            tr:nth-child(even) { background: #f9f9f9; }
          </style>
        </head>
        <body>
          <h1>${reportData.title}</h1>
          <div class="summary">
            ${Object.entries(reportData.summary).map(([key, value]) => `<p><strong>${key}:</strong> ${value}</p>`).join('')}
          </div>
          <table>
            <thead>
              <tr>${reportData.headers.map(h => `<th>${h}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${reportData.rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `)
    printWindow.document.close()
    printWindow.print()

    toast.success('PDF export dialog opened')
  }

  useEffect(() => {
    generateReport()
  }, [reportType])

  return (
    <div className="reports-page">
      <div className="page-header">
        <div>
          <h1>Reports</h1>
          <p>Generate and export reports</p>
        </div>
      </div>

      <div className="report-controls">
        <div className="control-group">
          <label htmlFor="reportType">Report Type</label>
          <select
            id="reportType"
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
          >
            <option value="inventory">Inventory Report</option>
            <option value="low-stock">Low Stock Report</option>
            <option value="sales">Sales Report</option>
            <option value="purchases">Purchase Report</option>
          </select>
        </div>

        {(reportType === 'sales' || reportType === 'purchases') && (
          <>
            <div className="control-group">
              <label htmlFor="startDate">Start Date</label>
              <input
                type="date"
                id="startDate"
                value={dateRange.start}
                onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
              />
            </div>

            <div className="control-group">
              <label htmlFor="endDate">End Date</label>
              <input
                type="date"
                id="endDate"
                value={dateRange.end}
                onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
              />
            </div>
          </>
        )}

        <button className="btn btn-primary" onClick={generateReport} disabled={loading}>
          {loading ? 'Generating...' : 'Generate Report'}
        </button>

        {reportData && (
          <>
            <button className="btn btn-outline" onClick={exportCSV}>
              Export CSV
            </button>
            <button className="btn btn-outline" onClick={exportPDF}>
              Export PDF
            </button>
          </>
        )}
      </div>

      {loading ? (
        <div className="loading-spinner">
          <div className="spinner"></div>
        </div>
      ) : reportData ? (
        <div className="report-content">
          <h2>{reportData.title}</h2>

          <div className="report-summary">
            {Object.entries(reportData.summary).map(([key, value]) => (
              <div key={key} className="summary-item">
                <span className="summary-label">{key}</span>
                <span className="summary-value">{value}</span>
              </div>
            ))}
          </div>

          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  {reportData.headers.map((header, i) => (
                    <th key={i}>{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {reportData.rows.length === 0 ? (
                  <tr>
                    <td colSpan={reportData.headers.length} className="empty-cell">
                      No data available
                    </td>
                  </tr>
                ) : (
                  reportData.rows.map((row, i) => (
                    <tr key={i}>
                      {row.map((cell, j) => (
                        <td key={j}>{cell}</td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  )
}
