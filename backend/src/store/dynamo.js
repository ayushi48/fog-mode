// Amazon DynamoDB store (single table, pk / sk, TTL on expiresAt).
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand, DeleteCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { config } from '../config.js';

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true, convertClassInstanceToMap: true },
});
const TableName = config.tableName;

export default {
  async putTrip(trip) {
    await db.send(new PutCommand({ TableName, Item: { pk: `USER#${trip.userId}`, sk: `TRIP#${trip.id}`, type: 'TRIP', ...trip } }));
  },
  async getTrip(userId, id) {
    const r = await db.send(new GetCommand({ TableName, Key: { pk: `USER#${userId}`, sk: `TRIP#${id}` } }));
    return r.Item || null;
  },
  async listTrips(userId) {
    const r = await db.send(new QueryCommand({
      TableName,
      KeyConditionExpression: 'pk = :pk AND begins_with(sk, :sk)',
      ExpressionAttributeValues: { ':pk': `USER#${userId}`, ':sk': 'TRIP#' },
    }));
    return r.Items || [];
  },
  async deleteTrip(userId, id) {
    const t = await this.getTrip(userId, id);
    if (t?.shareId) await db.send(new DeleteCommand({ TableName, Key: { pk: `SHARE#${t.shareId}`, sk: 'SHARE' } }));
    await db.send(new DeleteCommand({ TableName, Key: { pk: `USER#${userId}`, sk: `TRIP#${id}` } }));
  },
  async listActiveTrips() {
    const out = [];
    let ExclusiveStartKey;
    do {
      const r = await db.send(new ScanCommand({
        TableName,
        FilterExpression: '#t = :t AND #s = :s',
        ExpressionAttributeNames: { '#t': 'type', '#s': 'status' },
        ExpressionAttributeValues: { ':t': 'TRIP', ':s': 'active' },
        ExclusiveStartKey,
      }));
      out.push(...(r.Items || []));
      ExclusiveStartKey = r.LastEvaluatedKey;
    } while (ExclusiveStartKey);
    return out;
  },
  async putShare(shareId, userId, tripId) {
    await db.send(new PutCommand({ TableName, Item: { pk: `SHARE#${shareId}`, sk: 'SHARE', type: 'SHARE', userId, tripId } }));
  },
  async getShare(shareId) {
    const r = await db.send(new GetCommand({ TableName, Key: { pk: `SHARE#${shareId}`, sk: 'SHARE' } }));
    return r.Item || null;
  },
  async getUser() {
    return null; // Cognito handles users in AWS mode
  },
  async putUser() {},
};
