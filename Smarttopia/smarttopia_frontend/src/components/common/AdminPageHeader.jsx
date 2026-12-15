import React from "react";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

function AdminPageHeader({
    breadcrumb,
    title,
    description,

    headingIcon: HeadingIcon,
    headingIconClassName = "",
    headingIconSize = 24,

    showDashboardButton = true,
    dashboardPath = "/admin-dashboard",

    headerClassName = "",
    headingClassName = "",
    breadcrumbClassName = "",
    titleClassName = "",
    descriptionClassName = "",
    buttonClassName = ""
}) {

    const navigate = useNavigate();

    return (
        <header className={headerClassName}>

            <div className={headingClassName}>

                {HeadingIcon && (
                    <div className={headingIconClassName}>
                        <HeadingIcon size={headingIconSize} />
                    </div>
                )}

                <div>

                    {breadcrumb && (
                        <span className={breadcrumbClassName}>
                            {breadcrumb}
                        </span>
                    )}

                    <h1 className={titleClassName}>
                        {title}
                    </h1>

                    {description && (
                        <p className={descriptionClassName}>
                            {description}
                        </p>
                    )}

                </div>

            </div>

            {showDashboardButton && (
                <button
                    type="button"
                    className={buttonClassName}
                    onClick={() => navigate(dashboardPath)}
                >
                    <ArrowLeft size={17} />
                    Dashboard
                </button>
            )}

        </header>
    );
}

export default AdminPageHeader;