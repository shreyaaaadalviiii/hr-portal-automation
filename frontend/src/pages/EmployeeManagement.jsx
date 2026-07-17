import React, { useState, useEffect, useRef } from 'react';
import Card from '../components/UI/Card';
import Button from '../components/UI/Button';
import StatsCard from '../components/UI/StatsCard';
import { FormGroup, Input, Select } from '../components/UI/FormControls';
import { 
  UsersIcon, 
  DownloadIcon, 
  CheckCircleIcon, 
  AlertCircleIcon, 
  RefreshCwIcon,
  XIcon
} from '../components/UI/Icons';
import api from '../services/api';

export default function EmployeeManagement() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [roles, setRoles] = useState([]);
  
  // Search & Filtering state
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterRole, setFilterRole] = useState('');
  const [filterStatus, setFilterStatus] = useState('all'); // 'all', 'active', 'inactive'

  // Loading & UX states
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  
  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  
  // Form values state
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formDept, setFormDept] = useState('');
  const [formRole, setFormRole] = useState('');
  const [formIsActive, setFormIsActive] = useState(true);
  const [formError, setFormError] = useState('');

  // CSV Import state
  const [importSummary, setImportSummary] = useState(null);
  const fileInputRef = useRef(null);

  // Fetch initial data
  const fetchData = async () => {
    setLoading(true);
    setStatusMessage(null);
    try {
      const [usersRes, deptsRes, rolesRes] = await Promise.all([
        api.get('/users'),
        api.get('/departments'),
        api.get('/roles')
      ]);
      setEmployees(usersRes.data || []);
      setDepartments(deptsRes.data || []);
      setRoles(rolesRes.data || []);
    } catch (error) {
      console.error("Failed to load employee configuration:", error);
      setStatusMessage({
        type: 'error',
        text: 'Failed to connect to the backend server. Please verify the FastAPI service is online.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filtered lists
  const filteredEmployees = employees.filter((emp) => {
    const matchesSearch = 
      emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchTerm.toLowerCase());
      
    const matchesDept = filterDept ? emp.department_id === Number(filterDept) : true;
    const matchesRole = filterRole ? emp.role_id === Number(filterRole) : true;
    
    let matchesStatus = true;
    if (filterStatus === 'active') matchesStatus = emp.is_active === true;
    if (filterStatus === 'inactive') matchesStatus = emp.is_active === false;
    
    return matchesSearch && matchesDept && matchesRole && matchesStatus;
  });

  // Calculate Statistics
  const totalEmployees = employees.length;
  const activeEmployees = employees.filter(e => e.is_active).length;
  const totalDepartments = departments.length;
  const totalRoles = roles.length;

  // Open modal for add
  const handleOpenAddModal = () => {
    setIsEditMode(false);
    setCurrentUser(null);
    setFormName('');
    setFormEmail('');
    setFormDept('');
    setFormRole('');
    setFormIsActive(true);
    setFormError('');
    setShowModal(true);
  };

  // Open modal for edit
  const handleOpenEditModal = (employee) => {
    setIsEditMode(true);
    setCurrentUser(employee);
    setFormName(employee.name);
    setFormEmail(employee.email);
    setFormDept(employee.department_id);
    setFormRole(employee.role_id);
    setFormIsActive(employee.is_active);
    setFormError('');
    setShowModal(true);
  };

  // Form Submission
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    // Validations
    if (!formName.trim()) {
      setFormError('Name is required.');
      return;
    }
    if (!formEmail.trim()) {
      setFormError('Email is required.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (!formDept) {
      setFormError('Please select a department.');
      return;
    }
    if (!formRole) {
      setFormError('Please select a role.');
      return;
    }

    try {
      const payload = {
        name: formName.trim(),
        email: formEmail.trim(),
        department_id: Number(formDept),
        role_id: Number(formRole)
      };

      if (isEditMode) {
        payload.is_active = formIsActive;
        const response = await api.put(`/users/${currentUser.id}`, payload);
        setStatusMessage({
          type: 'success',
          text: `Employee updated successfully`
        });
      } else {
        const response = await api.post('/users', payload);
        setStatusMessage({
          type: 'success',
          text: `Employee added successfully`
        });
      }

      setShowModal(false);
      fetchData();
    } catch (error) {
      console.error("Save failed:", error);
      setFormError(error.response?.data?.detail || 'An error occurred while saving employee details.');
    }
  };

  // Deactivate or Delete Employee
  const handleDeleteEmployee = async (employee) => {
    const confirmationMsg = `Are you sure you want to deactivate this employee? 

${employee.name} (${employee.email})

If this employee has answered survey invitations, they will be set to inactive to preserve historical dashboards. Otherwise, their record will be permanently deleted.`;
    
    if (!window.confirm(confirmationMsg)) {
      return;
    }

    try {
      const response = await api.delete(`/users/${employee.id}`);
      const isDeactivated = response.data.deactivated;
      setStatusMessage({
        type: 'success',
        text: isDeactivated 
          ? `Employee deactivated successfully` 
          : `Employee deleted successfully`
      });
      fetchData();
    } catch (error) {
      console.error("Deletion failed:", error);
      setStatusMessage({
        type: 'error',
        text: error.response?.data?.detail || 'Failed to remove employee record.'
      });
    }
  };

  // Trigger Bulk Export
  const handleExportCSV = () => {
    window.open('http://127.0.0.1:8000/users/export/csv', '_blank');
  };

  // Trigger Bulk Import
  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    setLoading(true);
    setStatusMessage(null);
    setImportSummary(null);
    
    try {
      const response = await api.post('/users/import/csv', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      const { imported, duplicates, errors, total } = response.data;
      setImportSummary({
        imported,
        duplicates,
        errors,
        total
      });
      
      setStatusMessage({
        type: 'success',
        text: `CSV Import completed! Imported: ${imported}, Skipped duplicates: ${duplicates}, Errors: ${errors}.`
      });
      
      fetchData();
    } catch (error) {
      console.error("CSV Import failed:", error);
      setStatusMessage({
        type: 'error',
        text: error.response?.data?.detail || 'Failed to process employee CSV upload.'
      });
    } finally {
      // Clear file input so same file can be uploaded again if modified
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {statusMessage && (
        <div className={`alert alert-${statusMessage.type === 'success' ? 'success' : 'error'}`}>
          {statusMessage.type === 'success' ? <CheckCircleIcon size={18} /> : <AlertCircleIcon size={18} />}
          <span>{statusMessage.text}</span>
          <button 
            onClick={() => setStatusMessage(null)} 
            style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}
          >
            <XIcon size={14} />
          </button>
        </div>
      )}

      {/* Statistics Cards */}
      <div className="stats-grid">
        <StatsCard 
          label="Total Employees" 
          value={totalEmployees.toString()} 
          change="HR Roster" 
          changeDirection="neutral"
          icon={<UsersIcon size={24} />}
          variant="primary"
        />
        
        <StatsCard 
          label="Active Employees" 
          value={activeEmployees.toString()} 
          change={`${totalEmployees - activeEmployees} Inactive`} 
          changeDirection="neutral"
          icon={<CheckCircleIcon size={24} />}
          variant="success"
        />
        
        <StatsCard 
          label="Departments" 
          value={totalDepartments.toString()} 
          change="Target Groups" 
          changeDirection="neutral"
          icon={<UsersIcon size={24} />}
          variant="warning"
        />

        <StatsCard 
          label="Roles" 
          value={totalRoles.toString()} 
          change="Job Classifications" 
          changeDirection="neutral"
          icon={<UsersIcon size={24} />}
          variant="primary"
        />
      </div>

      {/* Filter and Action Header */}
      <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Top Row: Search and Actions */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>Employee Directory</h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                Add new hires, update profiles, deactivate historical accounts, and sync team records via CSV.
              </p>
            </div>
            
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
              <Button onClick={handleOpenAddModal} variant="primary">
                Add Employee
              </Button>
              
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept=".csv" 
                style={{ display: 'none' }} 
              />
              
              <Button onClick={() => fileInputRef.current.click()} variant="secondary">
                Import CSV
              </Button>
              
              <Button onClick={handleExportCSV} variant="secondary" icon={<DownloadIcon size={14} />}>
                Export CSV
              </Button>

              <button 
                onClick={fetchData} 
                className="btn btn-secondary" 
                style={{ padding: '10px' }}
                title="Refresh Directory"
                disabled={loading}
              >
                <RefreshCwIcon size={16} className={loading ? 'spinner' : ''} />
              </button>
            </div>
          </div>

          {/* Bottom Row: Filtering Controls */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
            <FormGroup label="Search Name or Email" id="dir-search" style={{ marginBottom: 0 }}>
              <input
                id="dir-search"
                type="text"
                placeholder="e.g. John Doe..."
                className="form-control"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </FormGroup>

            <FormGroup label="Filter Department" id="filter-dept" style={{ marginBottom: 0 }}>
              <select
                id="filter-dept"
                className="form-control"
                value={filterDept}
                onChange={(e) => setFilterDept(e.target.value)}
              >
                <option value="">All Departments</option>
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </FormGroup>

            <FormGroup label="Filter Role" id="filter-role" style={{ marginBottom: 0 }}>
              <select
                id="filter-role"
                className="form-control"
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
              >
                <option value="">All Roles</option>
                {roles.map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </FormGroup>

            <FormGroup label="Filter Status" id="filter-status" style={{ marginBottom: 0 }}>
              <select
                id="filter-status"
                className="form-control"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>
            </FormGroup>
          </div>
        </div>
      </Card>

      {/* Import Summary details if just uploaded */}
      {importSummary && (
        <Card title="Import Statistics" style={{ borderColor: 'var(--primary)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', textAlign: 'center' }}>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>TOTAL PROCESSED</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{importSummary.total}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--success)' }}>SUCCESSFULLY IMPORTED</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--success)' }}>{importSummary.imported}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--warning)' }}>SKIPPED (DUPLICATES)</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--warning)' }}>{importSummary.duplicates}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--danger)' }}>ERRORS / INVALID ROWS</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--danger)' }}>{importSummary.errors}</div>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
            <Button onClick={() => setImportSummary(null)} variant="secondary" style={{ padding: '4px 10px', fontSize: '0.8rem' }}>
              Dismiss Details
            </Button>
          </div>
        </Card>
      )}

      {/* Directory Table Card */}
      <Card>
        {loading && employees.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <svg className="spinner" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="3" style={{ width: '32px', height: '32px', margin: '0 auto 12px auto' }}>
              <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" />
              <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <p>Fetching active roster...</p>
          </div>
        ) : filteredEmployees.length === 0 ? (
          <div style={{ padding: '60px 40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <UsersIcon size={48} style={{ margin: '0 auto 16px auto', color: 'var(--text-muted)' }} />
            <h3 style={{ marginBottom: '8px' }}>No employees found</h3>
            <p style={{ maxWidth: '400px', margin: '0 auto 16px auto', fontSize: '0.9rem' }}>
              Try adjusting your filter options or search term, or add a new employee manually using the action bar.
            </p>
          </div>
        ) : (
          <div className="table-responsive" style={{ overflowX: 'auto' }}>
            <table className="table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  <th style={{ padding: '12px' }}>Name</th>
                  <th style={{ padding: '12px' }}>Email Address</th>
                  <th style={{ padding: '12px' }}>Department</th>
                  <th style={{ padding: '12px' }}>Role</th>
                  <th style={{ padding: '12px' }}>Status</th>
                  <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((emp) => (
                  <tr key={emp.id} style={{ borderBottom: '1px solid var(--border-color)', fontSize: '0.9rem' }}>
                    <td style={{ padding: '12px', fontWeight: 600 }}>{emp.name}</td>
                    <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{emp.email}</td>
                    <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{emp.department}</td>
                    <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{emp.role}</td>
                    <td style={{ padding: '12px' }}>
                      <span className={`badge ${emp.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {emp.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '8px', justifyContent: 'flex-end' }}>
                        <Button 
                          onClick={() => handleOpenEditModal(emp)} 
                          variant="secondary"
                          style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                        >
                          Edit
                        </Button>
                        {emp.is_active && (
                          <Button 
                            onClick={() => handleDeleteEmployee(emp)} 
                            variant="danger"
                            style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                          >
                            Deactivate
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add / Edit Modal Dialog */}
      {showModal && (
        <div 
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.4)',
            backdropFilter: 'blur(4px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
        >
          <div 
            className="card" 
            style={{ 
              width: '100%', 
              maxWidth: '500px', 
              boxShadow: 'var(--shadow-lg)', 
              position: 'relative',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
          >
            <button 
              onClick={() => setShowModal(false)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-muted)'
              }}
            >
              <XIcon size={20} />
            </button>

            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              <UsersIcon size={20} className="text-primary" />
              <span>{isEditMode ? 'Edit Employee Details' : 'Add New Employee'}</span>
            </h3>

            {formError && (
              <div className="alert alert-error" style={{ marginBottom: '16px', padding: '10px 14px' }}>
                <AlertCircleIcon size={16} />
                <span style={{ fontSize: '0.85rem' }}>{formError}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <FormGroup label="Full Name" id="emp-name">
                <input
                  id="emp-name"
                  type="text"
                  required
                  placeholder="e.g. Jane Doe"
                  className="form-control"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                />
              </FormGroup>

              <FormGroup label="Email Address" id="emp-email">
                <input
                  id="emp-email"
                  type="email"
                  required
                  placeholder="e.g. jane.doe@company.com"
                  className="form-control"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                />
              </FormGroup>

              <FormGroup label="Department" id="emp-dept">
                <select
                  id="emp-dept"
                  required
                  className="form-control"
                  value={formDept}
                  onChange={(e) => setFormDept(e.target.value)}
                >
                  <option value="">Select Department...</option>
                  {departments.map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </FormGroup>

              <FormGroup label="Role / Designation" id="emp-role">
                <select
                  id="emp-role"
                  required
                  className="form-control"
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value)}
                >
                  <option value="">Select Role...</option>
                  {roles.map(r => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </FormGroup>

              {isEditMode && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 0' }}>
                  <input
                    type="checkbox"
                    id="emp-active"
                    style={{ accentColor: 'var(--primary)', width: '16px', height: '16px', cursor: 'pointer' }}
                    checked={formIsActive}
                    onChange={(e) => setFormIsActive(e.target.checked)}
                  />
                  <label htmlFor="emp-active" style={{ fontSize: '0.9rem', fontWeight: 500, cursor: 'pointer', userSelect: 'none' }}>
                    Active Status
                  </label>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                <Button variant="secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
