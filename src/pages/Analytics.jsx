import { useState, useEffect } from "react";
import supabase from "../lib/supabase";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import {
  format,
  parseISO,
  subMonths,
  startOfMonth,
  endOfMonth,
  isWithinInterval,
} from "date-fns";
import "./Analytics.css";

const COLORS = [
  "#3B82F6",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#EC4899",
  "#06B6D4",
];

export default function Analytics() {
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState("6months");
  const [revenueData, setRevenueData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [supplierData, setSupplierData] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [orderStatusData, setOrderStatusData] = useState([]);
  const [inventoryMetrics, setInventoryMetrics] = useState({
    totalValue: 0,
    totalItems: 0,
    avgStock: 0,
    turnoverRate: 0,
  });

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const months =
        dateRange === "6months" ? 6 : dateRange === "3months" ? 3 : 12;

      // Fetch products for category distribution and inventory metrics
      const { data: products } = await supabase
        .from("products")
        .select("*, categories(name)");

      // Fetch orders
      const { data: orders } = await supabase
        .from("purchase_orders")
        .select("*");

      // Fetch order items for top products
      const { data: orderItems } = await supabase
        .from("order_items")
        .select("product_id, product_name, quantity, total_price");

      // Calculate metrics
      calculateInventoryMetrics(products || []);
      calculateRevenueData(orders || [], months);
      calculateCategoryDistribution(products || []);
      calculateSupplierDistribution(orders || []);
      calculateTopProducts(orderItems || []);
      calculateOrderStatus(orders || []);
    } catch (error) {
      console.error("Error fetching analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  const calculateInventoryMetrics = (products) => {
    const totalValue = products.reduce(
      (sum, p) => sum + p.quantity * (p.cost_price || 0),
      0,
    );
    const totalItems = products.reduce((sum, p) => sum + p.quantity, 0);
    const avgStock =
      products.length > 0 ? Math.round(totalItems / products.length) : 0;

    setInventoryMetrics({
      totalValue,
      totalItems,
      avgStock,
      turnoverRate: 4.2,
    });
  };

  const calculateRevenueData = (orders, months) => {
    const now = new Date();
    const data = [];

    for (let i = months - 1; i >= 0; i--) {
      const date = subMonths(now, i);
      const monthStart = startOfMonth(date);
      const monthEnd = endOfMonth(date);

      const monthOrders = orders.filter((o) => {
        const orderDate = parseISO(o.created_at);
        return isWithinInterval(orderDate, {
          start: monthStart,
          end: monthEnd,
        });
      });

      const revenue = monthOrders.reduce(
        (sum, o) => sum + (o.total_amount || 0),
        0,
      );
      const orderCount = monthOrders.length;

      data.push({
        month: format(date, "MMM"),
        revenue,
        orders: orderCount,
      });
    }

    setRevenueData(data);
  };

  const calculateCategoryDistribution = (products) => {
    const categoryMap = {};

    products.forEach((p) => {
      const cat = p.categories?.name || "Uncategorized";
      categoryMap[cat] = (categoryMap[cat] || 0) + p.quantity;
    });

    const data = Object.entries(categoryMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    setCategoryData(data);
  };

  const calculateSupplierDistribution = (orders) => {
    const supplierMap = {};

    // We need supplier info, so let's fetch it
    orders.forEach((o) => {
      const supplierId = o.supplier_id;
      supplierMap[supplierId] =
        (supplierMap[supplierId] || 0) + (o.total_amount || 0);
    });

    // Get supplier names
    supabase
      .from("suppliers")
      .select("id, name")
      .then(({ data: suppliers }) => {
        const data = Object.entries(supplierMap)
          .map(([id, value]) => {
            const supplier = suppliers?.find((s) => s.id === id);
            return {
              name: supplier?.name || "Unknown",
              value,
            };
          })
          .sort((a, b) => b.value - a.value)
          .slice(0, 6);

        setSupplierData(data);
      });
  };

  const calculateTopProducts = (items) => {
    const productMap = {};

    items.forEach((item) => {
      if (!productMap[item.product_name]) {
        productMap[item.product_name] = { quantity: 0, revenue: 0 };
      }
      productMap[item.product_name].quantity += item.quantity;
      productMap[item.product_name].revenue += item.total_price || 0;
    });

    const data = Object.entries(productMap)
      .map(([name, stats]) => ({
        name: name.length > 20 ? name.substring(0, 20) + "..." : name,
        quantity: stats.quantity,
        revenue: stats.revenue,
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    setTopProducts(data);
  };

  const calculateOrderStatus = (orders) => {
    const statusMap = {
      pending: 0,
      processing: 0,
      delivered: 0,
      cancelled: 0,
    };

    orders.forEach((o) => {
      if (statusMap[o.status] !== undefined) {
        statusMap[o.status]++;
      }
    });

    const data = Object.entries(statusMap).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value,
    }));

    setOrderStatusData(data);
  };

  if (loading) {
    return (
      <div className="analytics-page loading">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="analytics-page">
      <div className="page-header">
        <div>
          <h1>Analytics</h1>
          <p>Business insights and metrics</p>
        </div>
        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          className="date-range-select"
        >
          <option value="3months">Last 3 Months</option>
          <option value="6months">Last 6 Months</option>
          <option value="12months">Last 12 Months</option>
        </select>
      </div>

      {/* KPI Cards */}
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-icon green">💰</div>
          <div className="metric-content">
            <h3>${inventoryMetrics.totalValue.toLocaleString()}</h3>
            <p>Inventory Value</p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon blue">📦</div>
          <div className="metric-content">
            <h3>{inventoryMetrics.totalItems.toLocaleString()}</h3>
            <p>Total Items</p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon purple">📊</div>
          <div className="metric-content">
            <h3>{inventoryMetrics.avgStock}</h3>
            <p>Avg Stock/Product</p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon teal">🔄</div>
          <div className="metric-content">
            <h3>{inventoryMetrics.turnoverRate}x</h3>
            <p>Turnover Rate</p>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="charts-grid">
        {/* Revenue Trend */}
        <div className="chart-card large">
          <h2>Revenue & Orders Trend</h2>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={revenueData}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border-color)"
              />
              <XAxis dataKey="month" stroke="var(--text-secondary)" />
              <YAxis yAxisId="left" stroke="var(--text-secondary)" />
              <YAxis
                yAxisId="right"
                orientation="right"
                stroke="var(--text-secondary)"
              />
              <Tooltip
                contentStyle={{
                  background: "var(--card-bg)",
                  border: "1px solid var(--border-color)",
                  borderRadius: "8px",
                }}
              />
              <Legend />
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="revenue"
                stackId="1"
                stroke="#3B82F6"
                fill="#3B82F6"
                fillOpacity={0.3}
                name="Revenue ($)"
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="orders"
                stroke="#10B981"
                strokeWidth={2}
                name="Orders"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Order Status Distribution */}
        <div className="chart-card">
          <h2>Order Status</h2>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={orderStatusData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {orderStatusData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Category Distribution */}
        <div className="chart-card">
          <h2>Stock by Category</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={categoryData} layout="vertical">
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border-color)"
              />
              <XAxis type="number" stroke="var(--text-secondary)" />
              <YAxis
                dataKey="name"
                type="category"
                width={80}
                stroke="var(--text-secondary)"
              />
              <Tooltip
                contentStyle={{
                  background: "var(--card-bg)",
                  border: "1px solid var(--border-color)",
                  borderRadius: "8px",
                }}
              />
              <Bar dataKey="value" fill="#3B82F6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top Products */}
        <div className="chart-card">
          <h2>Top Selling Products</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topProducts}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border-color)"
              />
              <XAxis
                dataKey="name"
                stroke="var(--text-secondary)"
                tick={{ fontSize: 11 }}
              />
              <YAxis stroke="var(--text-secondary)" />
              <Tooltip
                contentStyle={{
                  background: "var(--card-bg)",
                  border: "1px solid var(--border-color)",
                  borderRadius: "8px",
                }}
              />
              <Legend />
              <Bar
                dataKey="revenue"
                fill="#10B981"
                name="Revenue ($)"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Supplier Distribution */}
        <div className="chart-card">
          <h2>Purchases by Supplier</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={supplierData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) =>
                  `${name.substring(0, 10)}... ${(percent * 100).toFixed(0)}%`
                }
                outerRadius={80}
                dataKey="value"
              >
                {supplierData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
