import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw httpError(400, 'Activity data is required');
  }

  const { userId, teamId, type, minutes } = input as Record<string, unknown>;
  if (
    typeof userId !== 'string'
    || typeof teamId !== 'string'
    || typeof type !== 'string'
    || type.trim().length === 0
  ) {
    throw httpError(400, 'Activity requires valid userId, teamId, and type values');
  }
  if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(teamId)) {
    throw httpError(400, 'Activity references must be valid IDs');
  }
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw httpError(400, 'Activity minutes must be a positive number');
  }

  const [user, team] = await Promise.all([
    User.findById(userId).select('_id').lean(),
    Team.findById(teamId).select('_id').lean(),
  ]);
  if (!user || !team) {
    throw httpError(404, 'Activity user or team does not exist');
  }

  const activity = await Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(_input: unknown) {
  if (!_input || typeof _input !== 'object') {
    throw httpError(400, 'Team data is required');
  }

  const { name, mascot, members } = _input as Record<string, unknown>;
  if (typeof name !== 'string' || name.trim().length === 0) {
    throw httpError(400, 'Team name is required');
  }
  if (typeof mascot !== 'string' || mascot.trim().length === 0) {
    throw httpError(400, 'Team mascot is required');
  }

  const memberIds = members === undefined ? [] : members;
  if (!Array.isArray(memberIds) || memberIds.some((member) => typeof member !== 'string' || !mongoose.isValidObjectId(member))) {
    throw httpError(400, 'Team members must be valid user IDs');
  }

  if (memberIds.length > 0) {
    const uniqueMemberIds = [...new Set(memberIds)];
    const existingUsers = await User.find({ _id: { $in: uniqueMemberIds } }).select('_id').lean();
    if (existingUsers.length !== uniqueMemberIds.length) {
      throw httpError(404, 'One or more team members do not exist');
    }
  }

  const team = await Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: memberIds,
  });
  return team.toObject();
}

export async function getLeaderboard() {
  const rows = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
    { $sort: { totalPoints: -1, _id: 1 } },
  ]);

  const teamIds = rows.map((row) => row._id);
  const teams = await Team.find({ _id: { $in: teamIds } })
    .select('_id name')
    .lean();
  const teamNames = new Map(
    teams.map((team) => [team._id.toString(), team.name]),
  );

  return rows
    .filter((row) => teamNames.has(row._id.toString()))
    .map((row, index) => ({
      teamName: teamNames.get(row._id.toString()),
      totalPoints: row.totalPoints,
      rank: index + 1,
    }));
}

export async function suggestWorkouts(userEmail: string) {
  if (typeof userEmail !== 'string' || userEmail.trim().length === 0) {
    throw httpError(404, 'User not found');
  }

  const normalizedEmail = userEmail.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).lean();
  if (!user) {
    throw httpError(404, 'User not found');
  }

  const recentActivities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(5)
    .lean();
  const recentType = recentActivities[0]?.type?.trim().toLowerCase();
  const activityFocus = recentType === 'run' || recentType === 'cycle'
    ? 'endurance'
    : recentType;
  const focus = activityFocus
    ?? user.fitnessGoal?.trim().toLowerCase()
    ?? '';

  const goalFocus = user.fitnessGoal?.trim().toLowerCase();
  const matchingFocuses = [...new Set([focus, goalFocus].filter((value): value is string => Boolean(value)))];
  const workouts = await Workout.find({
    focus: { $in: matchingFocuses },
  }).lean();

  if (workouts.length === 0) {
    return [];
  }

  const matchingWorkout = workouts.find((workout) =>
    workout.focus.toLowerCase() === focus
  ) ?? workouts[0];
  const reason = recentActivities[0]?.type
    ? `Recommended from your recent ${recentActivities[0].type} activity`
    : `Recommended to support your ${user.fitnessGoal} fitness goal`;

  return [{
    ...matchingWorkout,
    reason,
  }];
}

export { User };
