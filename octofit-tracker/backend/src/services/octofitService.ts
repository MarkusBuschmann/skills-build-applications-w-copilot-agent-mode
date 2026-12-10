import { Activity, Team, User, Workout } from '../models/index.js';
import { Types } from 'mongoose';

type ServiceError = Error & { status: number };
type ActivityInput = {
  userId?: unknown;
  teamId?: unknown;
  type?: unknown;
  minutes?: unknown;
};
type TeamInput = {
  name?: unknown;
  mascot?: unknown;
  members?: unknown;
};

function serviceError(status: number, message: string): ServiceError {
  return Object.assign(new Error(message), { status });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isObjectId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
}

function normalizeActivityFocus(type: string): string {
  const normalized = type.trim().toLowerCase();
  if (['run', 'running', 'cycle', 'cycling', 'walk', 'walking', 'swim', 'swimming'].includes(normalized)) return 'endurance';
  return normalized;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw serviceError(400, 'Activity details are required');
  const { userId, teamId, type, minutes } = input as ActivityInput;
  if (!isObjectId(userId) || !isObjectId(teamId)) throw serviceError(400, 'Valid userId and teamId are required');
  if (typeof type !== 'string' || !type.trim()) throw serviceError(400, 'Activity type is required');
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) {
    throw serviceError(400, 'Minutes must be a positive number');
  }

  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user || !team) throw serviceError(404, 'The requested user or team was not found');

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw serviceError(400, 'Team details are required');
  const { name, mascot, members } = input as TeamInput;
  if (typeof name !== 'string' || !name.trim()) throw serviceError(400, 'Team name is required');
  if (typeof mascot !== 'string' || !mascot.trim()) throw serviceError(400, 'Team mascot is required');
  if (members !== undefined && (!Array.isArray(members) || !members.every(isObjectId))) {
    throw serviceError(400, 'Team members must be valid user IDs');
  }
  const memberIds = (members ?? []) as string[];
  if (memberIds.length && await User.countDocuments({ _id: { $in: memberIds } }) !== memberIds.length) {
    throw serviceError(404, 'One or more team members were not found');
  }

  return Team.create({ name: name.trim(), mascot: mascot.trim(), members: memberIds });
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().select('_id name').lean(),
    Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const pointsByTeam = new Map(totals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));
  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: pointsByTeam.get(team._id.toString()) ?? 0,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((team, index) => ({ ...team, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) throw serviceError(404, 'No user was found for that email address');

  const [recentActivity, workouts] = await Promise.all([
    Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean(),
    Workout.find().lean(),
  ]);
  const preferredFocuses = [user.fitnessGoal, recentActivity ? normalizeActivityFocus(recentActivity.type) : undefined]
    .filter((focus): focus is string => Boolean(focus));
  const matchedFocus = preferredFocuses.find((focus) => workouts.some((workout) => workout.focus.toLowerCase() === focus.toLowerCase()));
  const recommendationFocus = matchedFocus ?? preferredFocuses[0];
  const matchingGoal = recommendationFocus?.toLowerCase() === user.fitnessGoal.toLowerCase();

  return workouts
    .sort((left, right) => {
      const leftMatches = left.focus.toLowerCase() === recommendationFocus?.toLowerCase();
      const rightMatches = right.focus.toLowerCase() === recommendationFocus?.toLowerCase();
      return Number(rightMatches) - Number(leftMatches) || left.title.localeCompare(right.title);
    })
    .map((workout) => ({
      ...workout,
      reason: workout.focus.toLowerCase() === recommendationFocus?.toLowerCase()
        ? matchingGoal
          ? `This workout supports your ${user.fitnessGoal} goal.`
          : `This workout matches your recent ${recentActivity?.type} activity.`
        : `This workout offers an alternative to your ${user.fitnessGoal} goal.`,
    }));
}

export { User };
