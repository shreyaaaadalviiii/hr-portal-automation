import { useEffect, useState } from "react";
import api from "./services/api";

// Layout components
import Sidebar from "./components/Layout/Sidebar";
import Header from "./components/Layout/Header";

// Page views
import DashboardHome from "./pages/DashboardHome";
import SingleSend from "./pages/SingleSend";
import BulkSend from "./pages/BulkSend";
import Templates from "./pages/Templates";
import Surveys from "./pages/Surveys";
import SurveyFilling from "./pages/SurveyFilling";
import EmployeeManagement from "./pages/EmployeeManagement";

// Icon components for warnings
import { AlertCircleIcon, RefreshCwIcon } from "./components/UI/Icons";

function App() {
  const [activeTab, setActiveTab] = useState("home");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [apiConnected, setApiConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [surveyToken, setSurveyToken] = useState(null);

  // App metrics state
  const [stats, setStats] = useState({
    totalSent: 1248,
    bulkCampaigns: 14
  });

  const incrementEmailsSent = (count) => {
    setStats(prev => ({
      ...prev,
      totalSent: prev.totalSent + count
    }));
  };

  const incrementCampaignsCount = (count) => {
    setStats(prev => ({
      ...prev,
      bulkCampaigns: prev.bulkCampaigns + count
    }));
  };

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const response = await api.get("/templates");
      setTemplates(response.data || []);
      setApiConnected(true);
    } catch (error) {
      console.error("Failed to load templates from API:", error);
      setApiConnected(false);
      
      // Seed dummy fallback templates for preview/demo purposes if backend is not running yet
      setTemplates([
        {
          id: 1,
          name: "Job Termination",
          subject: "Employment Termination Notice",
          body_template: "Dear {{recipient_name}},\n\nWe regret to inform you that your employment with {{company_name}} is being terminated, effective {{date}}.\n\nThis decision has been made due to the following reason:\n{{reason}}\n\nPlease coordinate with the HR Department to finalize your exit procedures, settle outstanding dues, and return all company-owned assets.\n\nWe thank you for your contributions during your tenure and wish you the best in your future endeavors.\n\nRegards,\nHR Operations Team\n{{company_name}}"
        },
        {
          id: 2,
          name: "Leave Notification",
          subject: "Leave of Absence Notification - {{recipient_name}}",
          body_template: "Dear {{recipient_name}},\n\nWe are writing to formally confirm your scheduled leave of absence from {{company_name}}, which has been registered in the system on {{date}}.\n\nThe details and approved guidelines regarding your leave period are noted below:\n{{reason}}\n\nPlease ensure that all current project files are updated and that a proper hand-over of your primary responsibilities is completed prior to your departure.\n\nIf you have any questions or require modifications to your leave period, please contact HR Leave Operations.\n\nRegards,\nHR Operations Team\n{{company_name}}"
        },
        {
          id: 3,
          name: "Policy Update",
          subject: "Notification of Company Policy Update: Ref. {{date}}",
          body_template: "Dear {{recipient_name}},\n\nPlease be advised that {{company_name}} is implementing an update to our official company policies, effective {{date}}.\n\nThe policy updates concern the following key details and areas:\n{{reason}}\n\nIt is the responsibility of all employees to review these updates and align their daily operations accordingly. You can access the complete updated handbook on the company intranet portal.\n\nThank you for your cooperation and dedication to maintaining our company standards.\n\nRegards,\nCompliance & HR Team\n{{company_name}}"
        },
        {
          id: 4,
          name: "Promotion Announcement",
          subject: "Promotion Announcement: Congratulations to {{recipient_name}}!",
          body_template: "Dear {{recipient_name}},\n\nWe are thrilled to announce your official promotion within {{company_name}}, effective {{date}}.\n\nThis advancement is in recognition of your outstanding performance, dedication, and leadership contributions:\n{{reason}}\n\nWe appreciate your hard work and look forward to seeing your continued success in this new capacity. Please join us in celebrating this wonderful milestone!\n\nRegards,\nExecutive Leadership Team\n{{company_name}}"
        },
        {
          id: 5,
          name: "Performance Improvement Notice",
          subject: "Notification of Performance Improvement Plan (PIP)",
          body_template: "Dear {{recipient_name}},\n\nThis letter serves as official notification that you are being placed on a Performance Improvement Plan (PIP) at {{company_name}}, starting {{date}}.\n\nThis action is being taken to address the following performance concerns and expectations:\n{{reason}}\n\nOver the course of the next 30 days, we expect to see significant, sustained progress in the areas outlined. Your supervisor will meet with you weekly to review your progress and provide guidance.\n\nFailure to meet and sustain the expected level of performance may lead to further disciplinary action, up to and including termination.\n\nRegards,\nHR Operations Team\n{{company_name}}"
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get("token");
    if (token) {
      setSurveyToken(token);
    }
    fetchTemplates();
  }, []);

  const renderActivePage = () => {
    switch (activeTab) {
      case "home":
        return (
          <DashboardHome 
            templatesCount={templates.length} 
            setActiveTab={setActiveTab} 
            stats={stats}
          />
        );
      case "single":
        return (
          <SingleSend 
            templates={templates} 
            incrementEmailsSent={incrementEmailsSent}
          />
        );
      case "bulk":
        return (
          <BulkSend 
            templates={templates} 
            incrementEmailsSent={incrementEmailsSent}
            incrementCampaignsCount={incrementCampaignsCount}
          />
        );
      case "templates":
        return (
          <Templates 
            templates={templates}
          />
        );
      case "surveys":
        return (
          <Surveys />
        );
      case "employees":
        return (
          <EmployeeManagement />
        );
      default:
        return (
          <DashboardHome 
            templatesCount={templates.length} 
            setActiveTab={setActiveTab} 
            stats={stats}
          />
        );
    }
  };

  if (surveyToken) {
    return <SurveyFilling token={surveyToken} />;
  }

  return (
    <div className="app-container">
      {/* Sidebar navigation */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
      />

      {/* Main dashboard view panels */}
      <div className="main-content">
        <Header 
          activeTab={activeTab} 
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          apiConnected={apiConnected}
        />

        {/* Global Alert Notification when FastAPI is disconnected */}
        {!apiConnected && !loading && (
          <div style={{ padding: '20px 32px 0 32px' }}>
            <div className="alert alert-error" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <AlertCircleIcon size={20} />
                <div>
                  <strong>FastAPI Connection Offline:</strong> Using local cached database templates. Please start your FastAPI backend server on <code>http://127.0.0.1:8000</code> to enable live integrations.
                </div>
              </div>
              <button 
                onClick={fetchTemplates}
                className="btn btn-secondary"
                style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
              >
                <RefreshCwIcon size={12} />
                <span>Retry Connection</span>
              </button>
            </div>
          </div>
        )}

        {/* Page body */}
        <main className="page-content">
          {loading ? (
            <div 
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%',
                minHeight: '400px',
                color: 'var(--text-secondary)'
              }}
            >
              <svg 
                className="spinner" 
                viewBox="0 0 24 24" 
                fill="none" 
                stroke="var(--primary)" 
                strokeWidth="3"
                style={{ width: '48px', height: '48px', marginBottom: '16px' }}
              >
                <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" />
                <path 
                  style={{ opacity: 0.75 }} 
                  fill="currentColor" 
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" 
                />
              </svg>
              <p style={{ fontWeight: 600 }}>Loading Portal Configuration...</p>
            </div>
          ) : (
            renderActivePage()
          )}
        </main>
      </div>
    </div>
  );
}

export default App;