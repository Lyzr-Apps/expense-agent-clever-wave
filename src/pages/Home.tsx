import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Textarea } from '@/components/ui/textarea'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'
import {
  Plus,
  Upload,
  FileText,
  CheckCircle,
  XCircle,
  AlertCircle,
  Clock,
  DollarSign,
  Calendar,
  MapPin,
  ShoppingBag,
  User,
  LayoutDashboard,
  ClipboardCheck,
  Shield,
  TrendingUp,
  ChevronRight,
  Loader2,
  Filter,
  X
} from 'lucide-react'
import { cn } from '@/lib/utils'

// Agent IDs
const AGENT_IDS = {
  expenseValidationManager: "696a33a09ea90559bbf3e9d2",
  receiptOCRAgent: "696a33299ea90559bbf3e9ab",
  policyComplianceAgent: "696a33429ea90559bbf3e9bc",
  fraudDetectionAgent: "696a335ea5272eccb326c716",
  employeeEligibilityAgent: "696a33799ea90559bbf3e9cd",
  managerDecisionAgent: "696a33bd9ea90559bbf3e9d3"
}

// TypeScript interfaces based on ACTUAL test responses
interface LineItem {
  description: string
  quantity: number
  unit_price: number
  total_price: number
}

interface ReceiptOCRResult {
  vendor_name: string
  vendor_location: string | null
  transaction_date: string
  transaction_time: string | null
  total_amount: number
  currency: string
  payment_method: string
  line_items: LineItem[]
  tax_amount: number
  receipt_number: string | null
  confidence_score: number
}

interface PolicyComplianceResult {
  is_compliant: boolean
  compliance_score: number
  violations: string[]
  checks_performed: {
    category_limit_check: string
    eligible_type_check: string
    documentation_check: string
    approval_required_check: string
  }
  policy_recommendations: string[]
  requires_manager_approval: boolean
  max_allowed_amount: number
  category: string
}

interface FraudDetectionResult {
  is_authentic: boolean
  fraud_risk_score: number
  fraud_indicators: string[]
  verification_checks: {
    image_integrity_check: string
    vendor_verification_check: string
    format_consistency_check: string
    location_verification_check: string
    duplicate_detection_check: string
  }
  vendor_details: {
    vendor_verified: boolean
    business_exists: boolean
    location_matches: boolean
  }
  recommended_action: string
  investigator_notes: string
}

interface EmployeeEligibilityResult {
  is_eligible: boolean
  eligibility_score: number
  eligibility_checks: {
    employment_status_check: string
    role_permissions_check: string
    location_authorization_check: string
    travel_approval_check: string
    allowance_limit_check: string
  }
  employee_profile: {
    employee_id: string
    department: string
    role: string
    employment_status: string
    work_location: string
    travel_authorized: boolean
  }
  allowances: {
    daily_meal_allowance: number
    remaining_meal_allowance: number
    travel_budget_remaining: number
    category_specific_limits: Record<string, number>
  }
  restrictions: string[]
  recommendations: string[]
}

interface ValidationManagerResult {
  validation_decision: string
  overall_confidence_score: number
  validation_summary: string
  sub_agent_results: {
    receipt_ocr: {
      status: string
      key_findings: {
        vendor_name: string
        vendor_location: string
        transaction_date: string
        total_amount: number
        currency: string
        line_items: LineItem[]
      }
    }
    policy_compliance: {
      status: string
      is_compliant: boolean
      violations: string[]
    }
    fraud_detection: {
      status: string
      is_authentic: boolean
      fraud_risk_score: number
    }
    employee_eligibility: {
      status: string
      is_eligible: boolean
      eligibility_score: number
    }
  }
  requires_manager_review: boolean
  recommended_actions: string[]
  risk_flags: string[]
  aggregated_data: {
    total_amount: number
    vendor_name: string
    transaction_date: string
    category: string
    employee_id: string
  }
}

interface ManagerDecisionResult {
  decision: string
  expense_id: string
  amount: number
  category: string
  reasoning: string
  policy_references: string[]
  conditions: string[]
  alternative_suggestions: string[]
}

interface Expense {
  id: string
  vendor: string
  amount: number
  date: string
  category: string
  status: 'pending' | 'approved' | 'rejected' | 'flagged'
  employee: string
  receiptUrl?: string
  validationResult?: ValidationManagerResult
  managerDecision?: ManagerDecisionResult
}

type ViewType = 'dashboard' | 'submission' | 'results' | 'review'

// Sub-components defined inline
function Sidebar({ currentView, onViewChange }: { currentView: ViewType; onViewChange: (view: ViewType) => void }) {
  const menuItems = [
    { id: 'dashboard' as ViewType, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'submission' as ViewType, label: 'New Expense', icon: Plus },
    { id: 'review' as ViewType, label: 'Manager Review', icon: ClipboardCheck }
  ]

  return (
    <div className="w-64 bg-slate-800 border-r border-slate-700 flex flex-col">
      <div className="p-6 border-b border-slate-700">
        <div className="flex items-center gap-2">
          <Shield className="h-8 w-8 text-blue-400" />
          <div>
            <h1 className="text-xl font-bold text-white">ExpenseFlow</h1>
            <p className="text-xs text-slate-400">Automation Platform</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 p-4">
        <div className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                onClick={() => onViewChange(item.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors",
                  currentView === item.id
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-slate-700 hover:text-white"
                )}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </button>
            )
          })}
        </div>
      </nav>
      <div className="p-4 border-t border-slate-700">
        <div className="flex items-center gap-3 px-2">
          <div className="h-10 w-10 rounded-full bg-slate-600 flex items-center justify-center">
            <User className="h-5 w-5 text-slate-300" />
          </div>
          <div>
            <p className="text-sm font-medium text-white">John Doe</p>
            <p className="text-xs text-slate-400">Employee</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function DashboardView({
  expenses,
  onNewExpense,
  onViewResults
}: {
  expenses: Expense[]
  onNewExpense: () => void
  onViewResults: (expense: Expense) => void
}) {
  const [filterStatus, setFilterStatus] = useState<string>('all')

  const filteredExpenses = filterStatus === 'all'
    ? expenses
    : expenses.filter(e => e.status === filterStatus)

  const monthlyTotal = expenses.reduce((sum, e) => sum + e.amount, 0)
  const pendingCount = expenses.filter(e => e.status === 'pending').length
  const approvedCount = expenses.filter(e => e.status === 'approved').length

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-600 text-white">Approved</Badge>
      case 'rejected':
        return <Badge className="bg-red-600 text-white">Rejected</Badge>
      case 'flagged':
        return <Badge className="bg-amber-600 text-white">Flagged</Badge>
      default:
        return <Badge className="bg-slate-600 text-white">Pending</Badge>
    }
  }

  return (
    <div className="flex-1 bg-slate-900 overflow-auto">
      <div className="p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold text-white mb-2">Employee Dashboard</h2>
            <p className="text-slate-400">Manage and track your expense submissions</p>
          </div>
          <Button onClick={onNewExpense} className="bg-blue-600 hover:bg-blue-700 text-white">
            <Plus className="h-5 w-5 mr-2" />
            New Expense
          </Button>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-6 mb-8">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-400">Monthly Total</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-blue-400" />
                <span className="text-3xl font-bold text-white">${monthlyTotal.toFixed(2)}</span>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-400">Pending</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-amber-400" />
                <span className="text-3xl font-bold text-white">{pendingCount}</span>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-400">Approved</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-400" />
                <span className="text-3xl font-bold text-white">{approvedCount}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 mb-6">
          <Filter className="h-5 w-5 text-slate-400" />
          <div className="flex gap-2">
            {['all', 'pending', 'approved', 'flagged', 'rejected'].map((status) => (
              <Button
                key={status}
                variant={filterStatus === status ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterStatus(status)}
                className={cn(
                  filterStatus === status
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-slate-800 text-slate-300 border-slate-600 hover:bg-slate-700"
                )}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </Button>
            ))}
          </div>
        </div>

        {/* Expenses Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredExpenses.length === 0 ? (
            <div className="col-span-full text-center py-12">
              <FileText className="h-16 w-16 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400 text-lg">No expenses found</p>
              <p className="text-slate-500 text-sm mt-2">Submit your first expense to get started</p>
            </div>
          ) : (
            filteredExpenses.map((expense) => (
              <Card
                key={expense.id}
                className="bg-slate-800 border-slate-700 hover:border-blue-500 transition-colors cursor-pointer"
                onClick={() => onViewResults(expense)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between mb-2">
                    <div className="h-12 w-12 rounded-lg bg-slate-700 flex items-center justify-center">
                      <ShoppingBag className="h-6 w-6 text-blue-400" />
                    </div>
                    {getStatusBadge(expense.status)}
                  </div>
                  <CardTitle className="text-lg text-white">{expense.vendor}</CardTitle>
                  <CardDescription className="text-slate-400">{expense.category}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-bold text-white">${expense.amount.toFixed(2)}</span>
                      <span className="text-sm text-slate-400">{expense.date}</span>
                    </div>
                    <Separator className="bg-slate-700" />
                    <div className="flex items-center gap-2 text-sm text-slate-400">
                      <Calendar className="h-4 w-4" />
                      <span>Submitted on {expense.date}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

function SubmissionView({
  onSubmit,
  onBack
}: {
  onSubmit: (data: { vendor: string; amount: string; category: string; date: string; description: string }) => void
  onBack: () => void
}) {
  const [formData, setFormData] = useState({
    vendor: '',
    amount: '',
    category: '',
    date: '',
    description: ''
  })
  const [isDragging, setIsDragging] = useState(false)
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file && (file.type.includes('image') || file.type === 'application/pdf')) {
      setUploadedFile(file)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setUploadedFile(file)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (formData.vendor && formData.amount && formData.category && formData.date) {
      onSubmit(formData)
    }
  }

  return (
    <div className="flex-1 bg-slate-900 overflow-auto">
      <div className="p-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <Button
              variant="outline"
              onClick={onBack}
              className="bg-slate-800 text-slate-300 border-slate-600 hover:bg-slate-700"
            >
              Back to Dashboard
            </Button>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-bold text-white mb-2">Submit New Expense</h2>
            <p className="text-slate-400">Upload your receipt and provide expense details</p>
          </div>

          <div className="grid grid-cols-2 gap-6">
            {/* Upload Zone */}
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Receipt Upload</CardTitle>
                <CardDescription className="text-slate-400">
                  Drag and drop or click to upload JPG, PNG, or PDF
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={cn(
                    "border-2 border-dashed rounded-lg p-8 text-center transition-colors",
                    isDragging
                      ? "border-blue-500 bg-blue-500/10"
                      : "border-slate-600 hover:border-slate-500"
                  )}
                >
                  <input
                    type="file"
                    id="receipt-upload"
                    accept="image/*,application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <label htmlFor="receipt-upload" className="cursor-pointer">
                    {uploadedFile ? (
                      <div className="space-y-3">
                        <CheckCircle className="h-12 w-12 text-green-400 mx-auto" />
                        <p className="text-white font-medium">{uploadedFile.name}</p>
                        <p className="text-sm text-slate-400">
                          {(uploadedFile.size / 1024).toFixed(2)} KB
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.preventDefault()
                            setUploadedFile(null)
                          }}
                          className="bg-slate-700 text-slate-300 border-slate-600"
                        >
                          <X className="h-4 w-4 mr-2" />
                          Remove
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <Upload className="h-12 w-12 text-slate-400 mx-auto" />
                        <div>
                          <p className="text-white font-medium mb-1">Drop your receipt here</p>
                          <p className="text-sm text-slate-400">or click to browse</p>
                        </div>
                      </div>
                    )}
                  </label>
                </div>
              </CardContent>
            </Card>

            {/* Expense Form */}
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Expense Details</CardTitle>
                <CardDescription className="text-slate-400">
                  Provide information about this expense
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="vendor" className="text-slate-300">Vendor Name</Label>
                    <Input
                      id="vendor"
                      placeholder="e.g., Hilton Hotel"
                      value={formData.vendor}
                      onChange={(e) => setFormData(prev => ({ ...prev, vendor: e.target.value }))}
                      className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                    />
                  </div>
                  <div>
                    <Label htmlFor="amount" className="text-slate-300">Amount (USD)</Label>
                    <Input
                      id="amount"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={formData.amount}
                      onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                      className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                    />
                  </div>
                  <div>
                    <Label htmlFor="category" className="text-slate-300">Category</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
                    >
                      <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-700 border-slate-600">
                        <SelectItem value="Meals">Meals</SelectItem>
                        <SelectItem value="Lodging">Lodging</SelectItem>
                        <SelectItem value="Travel">Travel</SelectItem>
                        <SelectItem value="Office Supplies">Office Supplies</SelectItem>
                        <SelectItem value="Entertainment">Entertainment</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="date" className="text-slate-300">Transaction Date</Label>
                    <Input
                      id="date"
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                      className="bg-slate-700 border-slate-600 text-white"
                    />
                  </div>
                  <div>
                    <Label htmlFor="description" className="text-slate-300">Business Purpose</Label>
                    <Textarea
                      id="description"
                      placeholder="e.g., Client meeting, conference attendance..."
                      value={formData.description}
                      onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                      className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                      rows={3}
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                    disabled={!formData.vendor || !formData.amount || !formData.category || !formData.date}
                  >
                    Submit Expense
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

function ResultsView({
  expense,
  onBack
}: {
  expense: Expense
  onBack: () => void
}) {
  const validationResult = expense.validationResult

  if (!validationResult) {
    return (
      <div className="flex-1 bg-slate-900 flex items-center justify-center">
        <p className="text-slate-400">No validation results available</p>
      </div>
    )
  }

  const getDecisionBadge = (decision: string) => {
    switch (decision) {
      case 'approved':
        return (
          <Badge className="bg-green-600 text-white text-lg px-4 py-2">
            <CheckCircle className="h-5 w-5 mr-2" />
            Auto-Approved
          </Badge>
        )
      case 'rejected':
        return (
          <Badge className="bg-red-600 text-white text-lg px-4 py-2">
            <XCircle className="h-5 w-5 mr-2" />
            Rejected
          </Badge>
        )
      default:
        return (
          <Badge className="bg-amber-600 text-white text-lg px-4 py-2">
            <AlertCircle className="h-5 w-5 mr-2" />
            Flagged for Review
          </Badge>
        )
    }
  }

  const getCheckBadge = (status: string) => {
    return status === 'pass' || status === 'success' ? (
      <Badge className="bg-green-600 text-white">Pass</Badge>
    ) : (
      <Badge className="bg-red-600 text-white">Fail</Badge>
    )
  }

  return (
    <div className="flex-1 bg-slate-900 overflow-auto">
      <div className="p-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-6">
            <Button
              variant="outline"
              onClick={onBack}
              className="bg-slate-800 text-slate-300 border-slate-600 hover:bg-slate-700"
            >
              Back to Dashboard
            </Button>
          </div>

          {/* Status Banner */}
          <Card className={cn(
            "mb-6 border-2",
            validationResult.validation_decision === 'approved'
              ? "bg-green-950 border-green-600"
              : validationResult.requires_manager_review
              ? "bg-amber-950 border-amber-600"
              : "bg-red-950 border-red-600"
          )}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  {getDecisionBadge(validationResult.validation_decision)}
                  <p className="text-white text-xl font-semibold mt-4 mb-2">
                    Validation Complete
                  </p>
                  <p className="text-slate-300">{validationResult.validation_summary}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-slate-400 mb-1">Confidence Score</p>
                  <p className="text-4xl font-bold text-white">
                    {(validationResult.overall_confidence_score * 100).toFixed(0)}%
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Validation Panels Grid */}
          <div className="grid grid-cols-2 gap-6 mb-6">
            {/* Receipt OCR Panel */}
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-white flex items-center gap-2">
                    <FileText className="h-5 w-5 text-blue-400" />
                    Receipt Data
                  </CardTitle>
                  {getCheckBadge(validationResult.sub_agent_results.receipt_ocr.status)}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-slate-400">Vendor</p>
                  <p className="text-white font-medium">
                    {validationResult.sub_agent_results.receipt_ocr.key_findings.vendor_name}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-400">Location</p>
                  <p className="text-white font-medium">
                    {validationResult.sub_agent_results.receipt_ocr.key_findings.vendor_location || 'N/A'}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-sm text-slate-400">Amount</p>
                    <p className="text-white font-medium">
                      ${validationResult.sub_agent_results.receipt_ocr.key_findings.total_amount.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Date</p>
                    <p className="text-white font-medium">
                      {validationResult.sub_agent_results.receipt_ocr.key_findings.transaction_date}
                    </p>
                  </div>
                </div>
                <Separator className="bg-slate-700" />
                <div>
                  <p className="text-sm text-slate-400 mb-2">Line Items</p>
                  <div className="space-y-2">
                    {validationResult.sub_agent_results.receipt_ocr.key_findings.line_items.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-sm">
                        <span className="text-slate-300">
                          {item.quantity}x {item.description}
                        </span>
                        <span className="text-white font-medium">
                          ${item.total_price.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Policy Compliance Panel */}
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-white flex items-center gap-2">
                    <Shield className="h-5 w-5 text-blue-400" />
                    Policy Compliance
                  </CardTitle>
                  {validationResult.sub_agent_results.policy_compliance.is_compliant ? (
                    <Badge className="bg-green-600 text-white">Compliant</Badge>
                  ) : (
                    <Badge className="bg-red-600 text-white">Non-Compliant</Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-slate-400 mb-2">Status</p>
                  <p className="text-white font-medium">
                    {validationResult.sub_agent_results.policy_compliance.is_compliant
                      ? 'All policy checks passed'
                      : 'Policy violations detected'}
                  </p>
                </div>
                {validationResult.sub_agent_results.policy_compliance.violations.length > 0 && (
                  <div>
                    <p className="text-sm text-slate-400 mb-2">Violations</p>
                    <div className="space-y-1">
                      {validationResult.sub_agent_results.policy_compliance.violations.map((violation, idx) => (
                        <div key={idx} className="flex items-start gap-2">
                          <AlertCircle className="h-4 w-4 text-red-400 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-slate-300">{violation}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Fraud Detection Panel */}
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-white flex items-center gap-2">
                    <Shield className="h-5 w-5 text-blue-400" />
                    Fraud Detection
                  </CardTitle>
                  {validationResult.sub_agent_results.fraud_detection.is_authentic ? (
                    <Badge className="bg-green-600 text-white">Authentic</Badge>
                  ) : (
                    <Badge className="bg-red-600 text-white">Suspicious</Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-slate-400 mb-1">Risk Score</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-slate-700 rounded-full h-2">
                      <div
                        className={cn(
                          "h-2 rounded-full transition-all",
                          validationResult.sub_agent_results.fraud_detection.fraud_risk_score < 0.3
                            ? "bg-green-500"
                            : validationResult.sub_agent_results.fraud_detection.fraud_risk_score < 0.7
                            ? "bg-amber-500"
                            : "bg-red-500"
                        )}
                        style={{
                          width: `${validationResult.sub_agent_results.fraud_detection.fraud_risk_score * 100}%`
                        }}
                      />
                    </div>
                    <span className="text-white font-medium">
                      {(validationResult.sub_agent_results.fraud_detection.fraud_risk_score * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-slate-400 mb-1">Verification Status</p>
                  <p className="text-white font-medium">
                    {validationResult.sub_agent_results.fraud_detection.is_authentic
                      ? 'Receipt verified as authentic'
                      : 'Authenticity concerns detected'}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Employee Eligibility Panel */}
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-white flex items-center gap-2">
                    <User className="h-5 w-5 text-blue-400" />
                    Employee Eligibility
                  </CardTitle>
                  {validationResult.sub_agent_results.employee_eligibility.is_eligible ? (
                    <Badge className="bg-green-600 text-white">Eligible</Badge>
                  ) : (
                    <Badge className="bg-red-600 text-white">Not Eligible</Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-slate-400 mb-1">Eligibility Score</p>
                  <p className="text-2xl font-bold text-white">
                    {(validationResult.sub_agent_results.employee_eligibility.eligibility_score * 100).toFixed(0)}%
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-400 mb-1">Status</p>
                  <p className="text-white font-medium">
                    {validationResult.sub_agent_results.employee_eligibility.is_eligible
                      ? 'All eligibility checks passed'
                      : 'Eligibility requirements not met'}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recommended Actions */}
          {validationResult.recommended_actions.length > 0 && (
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-blue-400" />
                  Recommended Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {validationResult.recommended_actions.map((action, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <ChevronRight className="h-5 w-5 text-blue-400 mt-0.5 flex-shrink-0" />
                      <span className="text-slate-300">{action}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

function ManagerReviewView({
  expenses,
  onDecision
}: {
  expenses: Expense[]
  onDecision: (expenseId: string, decision: 'approved' | 'rejected', reasoning: string) => void
}) {
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null)
  const [reasoning, setReasoning] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const flaggedExpenses = expenses.filter(e => e.status === 'flagged')

  const handleDecision = async (decision: 'approved' | 'rejected') => {
    if (!selectedExpense || !reasoning.trim()) return

    setIsSubmitting(true)
    await onDecision(selectedExpense.id, decision, reasoning)
    setIsSubmitting(false)
    setSelectedExpense(null)
    setReasoning('')
  }

  return (
    <div className="flex-1 bg-slate-900 flex">
      {/* Left Panel - Flagged Items List */}
      <div className="w-96 border-r border-slate-700 flex flex-col">
        <div className="p-6 border-b border-slate-700">
          <h2 className="text-2xl font-bold text-white mb-2">Review Queue</h2>
          <p className="text-slate-400">{flaggedExpenses.length} items flagged for review</p>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-3">
            {flaggedExpenses.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-3" />
                <p className="text-slate-400">No items to review</p>
              </div>
            ) : (
              flaggedExpenses.map((expense) => (
                <Card
                  key={expense.id}
                  className={cn(
                    "cursor-pointer transition-colors",
                    selectedExpense?.id === expense.id
                      ? "bg-blue-950 border-blue-600"
                      : "bg-slate-800 border-slate-700 hover:border-slate-600"
                  )}
                  onClick={() => setSelectedExpense(expense)}
                >
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="text-white font-medium">{expense.vendor}</p>
                        <p className="text-sm text-slate-400">{expense.employee}</p>
                      </div>
                      <Badge className="bg-amber-600 text-white">Flagged</Badge>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-xl font-bold text-white">${expense.amount.toFixed(2)}</span>
                      <span className="text-sm text-slate-400">{expense.date}</span>
                    </div>
                    <div className="mt-2">
                      <span className="text-xs text-slate-500">{expense.category}</span>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Right Panel - Detail View */}
      <div className="flex-1 overflow-auto">
        {selectedExpense ? (
          <div className="p-8">
            <div className="max-w-4xl mx-auto">
              <div className="mb-6">
                <h3 className="text-2xl font-bold text-white mb-2">
                  Review Expense: {selectedExpense.vendor}
                </h3>
                <p className="text-slate-400">
                  Submitted by {selectedExpense.employee} on {selectedExpense.date}
                </p>
              </div>

              {selectedExpense.validationResult && (
                <div className="space-y-6">
                  {/* Expense Summary */}
                  <Card className="bg-slate-800 border-slate-700">
                    <CardHeader>
                      <CardTitle className="text-white">Expense Summary</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-slate-400">Amount</p>
                          <p className="text-2xl font-bold text-white">
                            ${selectedExpense.validationResult.aggregated_data.total_amount.toFixed(2)}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-slate-400">Category</p>
                          <p className="text-lg font-medium text-white">
                            {selectedExpense.validationResult.aggregated_data.category}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-slate-400">Vendor</p>
                          <p className="text-white font-medium">
                            {selectedExpense.validationResult.aggregated_data.vendor_name}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-slate-400">Date</p>
                          <p className="text-white font-medium">
                            {selectedExpense.validationResult.aggregated_data.transaction_date}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Validation Summary */}
                  <Card className="bg-slate-800 border-slate-700">
                    <CardHeader>
                      <CardTitle className="text-white">Validation Summary</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-slate-300 mb-4">
                        {selectedExpense.validationResult.validation_summary}
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-slate-400">Confidence Score:</span>
                        <span className="text-lg font-bold text-white">
                          {(selectedExpense.validationResult.overall_confidence_score * 100).toFixed(0)}%
                        </span>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Risk Flags */}
                  {selectedExpense.validationResult.risk_flags.length > 0 && (
                    <Card className="bg-red-950 border-red-600">
                      <CardHeader>
                        <CardTitle className="text-white flex items-center gap-2">
                          <AlertCircle className="h-5 w-5 text-red-400" />
                          Risk Flags
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-2">
                          {selectedExpense.validationResult.risk_flags.map((flag, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <XCircle className="h-5 w-5 text-red-400 mt-0.5 flex-shrink-0" />
                              <span className="text-slate-200">{flag}</span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  )}

                  {/* Decision Form */}
                  <Card className="bg-slate-800 border-slate-700">
                    <CardHeader>
                      <CardTitle className="text-white">Manager Decision</CardTitle>
                      <CardDescription className="text-slate-400">
                        Provide your decision and reasoning
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <Label htmlFor="reasoning" className="text-slate-300">Reasoning</Label>
                        <Textarea
                          id="reasoning"
                          placeholder="Explain your decision..."
                          value={reasoning}
                          onChange={(e) => setReasoning(e.target.value)}
                          className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                          rows={4}
                        />
                      </div>
                      <div className="flex gap-3">
                        <Button
                          onClick={() => handleDecision('approved')}
                          disabled={!reasoning.trim() || isSubmitting}
                          className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                        >
                          {isSubmitting ? (
                            <>
                              <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                              Processing...
                            </>
                          ) : (
                            <>
                              <CheckCircle className="h-5 w-5 mr-2" />
                              Approve
                            </>
                          )}
                        </Button>
                        <Button
                          onClick={() => handleDecision('rejected')}
                          disabled={!reasoning.trim() || isSubmitting}
                          className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                        >
                          {isSubmitting ? (
                            <>
                              <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                              Processing...
                            </>
                          ) : (
                            <>
                              <XCircle className="h-5 w-5 mr-2" />
                              Reject
                            </>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <ClipboardCheck className="h-16 w-16 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400 text-lg">Select an expense to review</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// Main Home component
export default function Home() {
  const [currentView, setCurrentView] = useState<ViewType>('dashboard')
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [currentExpense, setCurrentExpense] = useState<Expense | null>(null)

  const handleSubmitExpense = async (formData: {
    vendor: string
    amount: string
    category: string
    date: string
    description: string
  }) => {
    setIsLoading(true)

    try {
      // Call Expense Validation Manager agent
      const message = `Validate complete expense submission: Receipt from ${formData.vendor}, Amount: $${formData.amount}, Date: ${formData.date}, Category: ${formData.category}, Business Purpose: ${formData.description}`

      const result = await callAIAgent(message, AGENT_IDS.expenseValidationManager)

      if (result.success && result.response.status === 'success') {
        const validationResult = result.response.result as ValidationManagerResult

        // Determine status based on validation decision
        let status: 'pending' | 'approved' | 'rejected' | 'flagged' = 'pending'
        if (validationResult.validation_decision === 'approved') {
          status = 'approved'
        } else if (validationResult.validation_decision === 'rejected') {
          status = 'rejected'
        } else if (validationResult.requires_manager_review) {
          status = 'flagged'
        }

        const newExpense: Expense = {
          id: `EXP-${Date.now()}`,
          vendor: formData.vendor,
          amount: parseFloat(formData.amount),
          date: formData.date,
          category: formData.category,
          status,
          employee: 'John Doe',
          validationResult
        }

        setExpenses(prev => [newExpense, ...prev])
        setCurrentExpense(newExpense)
        setCurrentView('results')
      }
    } catch (error) {
      console.error('Error submitting expense:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleManagerDecision = async (
    expenseId: string,
    decision: 'approved' | 'rejected',
    reasoning: string
  ) => {
    setIsLoading(true)

    try {
      const expense = expenses.find(e => e.id === expenseId)
      if (!expense) return

      const message = `Process manager decision: Expense ID: ${expenseId}, Decision: ${decision.toUpperCase()}, Manager: Mike Johnson, Reasoning: ${reasoning}, Employee Email: employee@company.com, Amount: $${expense.amount.toFixed(2)}, Category: ${expense.category}`

      const result = await callAIAgent(message, AGENT_IDS.managerDecisionAgent)

      if (result.success && result.response.status === 'success') {
        const managerDecision = result.response.result as ManagerDecisionResult

        setExpenses(prev => prev.map(e =>
          e.id === expenseId
            ? {
                ...e,
                status: decision === 'approved' ? 'approved' : 'rejected',
                managerDecision
              }
            : e
        ))
      }
    } catch (error) {
      console.error('Error processing manager decision:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleViewResults = (expense: Expense) => {
    setCurrentExpense(expense)
    setCurrentView('results')
  }

  return (
    <div className="min-h-screen bg-slate-900 flex">
      <Sidebar currentView={currentView} onViewChange={setCurrentView} />

      {isLoading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="pt-6 flex flex-col items-center">
              <Loader2 className="h-12 w-12 text-blue-400 animate-spin mb-4" />
              <p className="text-white font-medium">Processing expense validation...</p>
              <p className="text-sm text-slate-400 mt-2">This may take a few moments</p>
            </CardContent>
          </Card>
        </div>
      )}

      {currentView === 'dashboard' && (
        <DashboardView
          expenses={expenses}
          onNewExpense={() => setCurrentView('submission')}
          onViewResults={handleViewResults}
        />
      )}

      {currentView === 'submission' && (
        <SubmissionView
          onSubmit={handleSubmitExpense}
          onBack={() => setCurrentView('dashboard')}
        />
      )}

      {currentView === 'results' && currentExpense && (
        <ResultsView
          expense={currentExpense}
          onBack={() => setCurrentView('dashboard')}
        />
      )}

      {currentView === 'review' && (
        <ManagerReviewView
          expenses={expenses}
          onDecision={handleManagerDecision}
        />
      )}
    </div>
  )
}
