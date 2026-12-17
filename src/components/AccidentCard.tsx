import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../ui/Card';
import { StatusBadge } from '../ui/Badge';
import { colors, radius } from '../theme';
import { timeAgo } from '../utils/timeUtils';
import type { Accident } from '../types';

export function AccidentCard({ accident, onPress }: { accident: Accident; onPress: () => void }) {
  const urgent = accident.status === 'PENDING';
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: radius.md,
            backgroundColor: urgent ? colors.dangerSoft : colors.surfaceRaised,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 14,
          }}
        >
          <Ionicons name={urgent ? 'warning' : 'radio-outline'} size={21} color={urgent ? colors.danger : colors.info} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: colors.text, fontSize: 15, fontWeight: '700' }} numberOfLines={1}>
              {accident.deviceId
                ? `Device ${accident.deviceId}`
                : `Incident ${accident.id.slice(0, 8)}`}
            </Text>
          </View>
          <Text style={{ color: colors.textFaint, fontSize: 12, marginTop: 3 }}>
            {timeAgo(accident.createdAt)} · {accident.latitude.toFixed(4)}, {accident.longitude.toFixed(4)}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', marginLeft: 10 }}>
          <StatusBadge status={accident.status} />
          <Ionicons name="chevron-forward" size={16} color={colors.textFaint} style={{ marginTop: 6 }} />
        </View>
      </Card>
    </TouchableOpacity>
  );
}
