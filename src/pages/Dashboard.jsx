import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import supabase from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts'
import { format, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isWithinInterval, parseISO } from 'date-fns'
import './Dashboard.css'

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899']

export default function Dashboard() {
  const { profile } = useAuth()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalProducts: 0,
    lowStockProducts: 0,
    totalSuppliers: 0,
    totalOrders: 0,
    revenue: 0,
    pendingOrders: 0,
  })
  const [revenueData, setRevenueData] = useState([])
  const [categoryData, setCategoryData] = useState([])
  const [recentActivities, setRecentActivities] = useState([])
  const [lowStockItems, setLowStockItems] = useState([])

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)

      // Fetch products count and low stock items
      const { data: products, error: productsError } = await supabase
        .from('products')
        .select('id, name, quantity, reorder_level, category_id, is_low_stock, categories(name)')

      if (productsError) throw productsError

      const lowStock = products?.filter(p => p.is_low_stock) || []

      // Fetch suppliers count
      const { count: suppliersCount, error: suppliersError } = await supabase
        .from('suppliers')
        .select('*', { count: 'exact', head: true })

      if (suppliersError) throw suppliersError

      // Fetch orders
      const { data: orders, error: ordersError } = await supabase
        .from('purchase_orders')
        .select('id, total_amount, status, created_at')

      if (ordersError) throw ordersError

      const pendingOrders = orders?.filter(o => o.status === 'pending') || []
      const totalRevenue = orders?.reduce((sum, o) => sum + (o.total_amount || 0), 0) || 0

      // Fetch activity logs
      const { data: activities, error: activitiesError } = await supabase
        .from('activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10)

      if (activitiesError) throw activitiesError

      setStats({
        totalProducts: products?.length || 0,
        lowStockProducts: lowStock.length,
        totalSuppliers: suppliersCount || 0,
        totalOrders: orders?.length || 0,
        revenue: totalRevenue,
        pendingOrders: pendingOrders.length,
      })

      setLowStockItems(lowStock)
      setRecentActivities(activities || [])

      // Calculate revenue data by month
      const monthlyRevenue = calculateMonthlyRevenue(orders || [])
      setRevenueData(monthlyRevenue)

      // Calculate category distribution
      const categoryDistribution = calculateCategoryDistribution(products || [])
      setCategoryData(categoryDistribution)

    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const calculateMonthlyRevenue = (orders) => {
    const months = []
    const now = new Date()

    for (let i = 5; i >= 0; i--) {
      const date = subMonths(now, i)
      const monthStart = startOfMonth(date)
      const monthEnd = endOfMonth(date)

      const monthOrders = orders.filter(order => {
        const orderDate = parseISO(order.created_at)
        return isWithinInterval(orderDate, { start: monthStart, end: monthEnd })
      })

      const revenue = monthOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0)

      months.push({
        month: format(date, 'MMM'),
        revenue: revenue,
        orders: monthOrders.length,
      })
    }

    return months
  }

  const calculateCategoryDistribution = (products) => {
    const categoryMap = {}

    products.forEach(product => {
      const categoryName = product.categories?.name || 'Uncategorized'
      categoryMap[categoryName] = (categoryMap[categoryName] || 0) + 1
    })

    return Object.entries(categoryMap).map(([name, value]) => ({
      name,
      value,
    }))
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return '#F59E0B'
      case 'processing': return '#3B82F6'
      case 'delivered': return '#10B981'
      case 'cancelled': return '#EF4444'
      default: return '#6B7280'
    }
  }

  const getActivityIcon = (action) => {
    if (action.includes('created') || action.includes('added')) return '➕'
    if (action.includes('updated') || action.includes('modified')) return '✏️'
    if (action.includes('deleted') || action.includes('removed')) return '🗑️'
    return '📋'
  }

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner"></div>
        <p>Loading dashboard...</p>
      </div>
    )
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Dashboard</h1>
          <p>Welcome back, {profile?.full_name || 'User'}!</p>
        </div>
        <div className="header-actions">
          <Link to="/products/new" className="btn btn-primary">
            + Add Product
          </Link>
          <Link to="/orders/new" className="btn btn-outline">
            + New Order
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon blue">📦</div>
          <div className="stat-content">
            <h3>{stats.totalProducts}</h3>
            <p>Total Products</p>
          </div>
        </div>

        <div className="stat-card warning">
          <div className="stat-icon orange">⚠️</div>
          <div className="stat-content">
            <h3>{stats.lowStockProducts}</h3>
            <p>Low Stock Items</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">🏭</div>
          <div className="stat-content">
            <h3>{stats.totalSuppliers}</h3>
            <p>Active Suppliers</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon purple">🛒</div>
          <div className="stat-content">
            <h3>{stats.totalOrders}</h3>
            <p>Total Orders</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon teal">💰</div>
          <div className="stat-content">
            <h3>${stats.revenue.toLocaleString()}</h3>
            <p>Total Revenue</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon amber">⏳</div>
          <div className="stat-content">
            <h3>{stats.pendingOrders}</h3>
            <p>Pending Orders</p>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="charts-grid">
        <div className="chart-card">
          <h2>Revenue Trend (Last 6 Months)</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="month" stroke="var(--text-secondary)" />
              <YAxis stroke="var(--text-secondary)" />
              <Tooltip
                contentStyle={{
                  background: 'var(--card-bg)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#3B82F6"
                strokeWidth={2}
                dot={{ fill: '#3B82F6' }}
                name="Revenue ($)"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h2>Inventory Distribution</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={categoryData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {categoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: 'var(--card-bg)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="bottom-grid">
        {/* Low Stock Alert */}
        <div className="info-card">
          <div className="info-card-header">
            <h2>Low Stock Alert</h2>
            <Link to="/products?filter=low-stock">View All</Link>
          </div>
          <div className="low-stock-list">
            {lowStockItems.length === 0 ? (
              <p className="empty-text">All products are well stocked</p>
            ) : (
              lowStockItems.slice(0, 5).map((item) => (
                <div key={item.id} className="low-stock-item">
                  <div className="item-info">
                    <span className="item-name">{item.name}</span>
                    <span className="item-category">{item.categories?.name || 'Uncategorized'}</span>
                  </div>
                  <div className="item-stock">
                    <span className="stock-count">{item.quantity}</span>
                    <span className="stock-label">/ {item.reorder_level}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Activities */}
        <div className="info-card">
          <div className="info-card-header">
            <h2>Recent Activities</h2>
          </div>
          <div className="activities-list">
            {recentActivities.length === 0 ? (
              <p className="empty-text">No recent activities</p>
            ) : (
              recentActivities.map((activity) => (
                <div key={activity.id} className="activity-item">
                  <span className="activity-icon">{getActivityIcon(activity.action)}</span>
                  <div className="activity-content">
                    <p className="activity-text">{activity.action}</p>
                    <span className="activity-time">
                      {format(parseISO(activity.created_at), 'MMM d, h:mm a')}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
