import random

class RLAgent:
    def __init__(self):
        self.q_table = {}  # Simplified: state -> {action: value}
        self.actions = ["SCALE_UP", "SCALE_DOWN", "HOLD"]
        self.learning_rate = 0.1
        self.discount_factor = 0.9

    def get_state(self, cpu_util):
        if cpu_util < 30: return "LOW"
        if cpu_util > 70: return "HIGH"
        return "NORMAL"

    def decide_action(self, cpu_util):
        state = self.get_state(cpu_util)
        if state not in self.q_table:
            self.q_table[state] = {a: 0.0 for a in self.actions}
        
        # Epsilon-greedy (simplified)
        if random.random() < 0.1:
            return random.choice(self.actions)
        
        return max(self.q_table[state], key=self.q_table[state].get)

    def update_q_table(self, state, action, reward, next_state):
        if state not in self.q_table: self.q_table[state] = {a: 0.0 for a in self.actions}
        if next_state not in self.q_table: self.q_table[next_state] = {a: 0.0 for a in self.actions}
        
        old_value = self.q_table[state][action]
        next_max = max(self.q_table[next_state].values())
        
        new_value = old_value + self.learning_rate * (reward + self.discount_factor * next_max - old_value)
        self.q_table[state][action] = new_value
