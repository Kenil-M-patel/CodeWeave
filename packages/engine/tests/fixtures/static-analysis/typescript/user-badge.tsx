import React, { useState, useEffect } from 'react';
import type { UserProfile } from './auth-service';

export interface UserBadgeProps {
  user: UserProfile;
  onRefresh?: () => void;
}

export const UserBadge: React.FC<UserBadgeProps> = ({ user, onRefresh }) => {
  const [badgeCount, setBadgeCount] = useState<number>(0);

  useEffect(() => {
    setBadgeCount(user.roles.length);
  }, [user]);

  const handleClick = () => {
    if (onRefresh) {
      onRefresh();
    }
  };

  return (
    <div className="user-badge" onClick={handleClick}>
      <span>{user.name}</span>
      <span className="count">{badgeCount}</span>
    </div>
  );
};

export default UserBadge;
