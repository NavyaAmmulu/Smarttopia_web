import React from "react";

function AdminDataState({
    type = "empty",
    className = "",
    icon: Icon,
    iconClassName = "",
    message,
    title,
    description,
    actionLabel,
    onAction,
    actionIcon: ActionIcon,
    children
}) {

    if (type === "loading") {
        return (
            <div className={className}>
                {Icon && (
                    <Icon
                        size={32}
                        className={iconClassName}
                    />
                )}

                <p>{message}</p>
            </div>
        );
    }

    if (type === "error") {
        return (
            <div className={className}>
                <p>{message}</p>

                {actionLabel && onAction && (
                    <button
                        type="button"
                        onClick={onAction}
                    >
                        {actionLabel}
                    </button>
                )}
            </div>
        );
    }

    return (
        <div className={className}>

            {Icon && (
                <div className={`${className}-icon`}>
                    <Icon size={35} />
                </div>
            )}

            {title && <h3>{title}</h3>}

            {description && <p>{description}</p>}

            {actionLabel && onAction && (
                <button
                    type="button"
                    onClick={onAction}
                >
                    {ActionIcon && <ActionIcon size={18} />}
                    {actionLabel}
                </button>
            )}

            {children}

        </div>
    );
}

export default AdminDataState;