<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Category;

class CategorySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $categories = [
            // Default expense categories
            ['name' => 'Food', 'type' => 'expense', 'color' => '#10b981'],          // emerald-500
            ['name' => 'Transport', 'type' => 'expense', 'color' => '#3b82f6'],     // blue-500
            ['name' => 'Utilities', 'type' => 'expense', 'color' => '#f59e0b'],     // amber-500
            ['name' => 'Entertainment', 'type' => 'expense', 'color' => '#8b5cf6'], // violet-500
            ['name' => 'Health', 'type' => 'expense', 'color' => '#ef4444'],        // red-500
            ['name' => 'Other', 'type' => 'expense', 'color' => '#6b7280'],         // gray-500

            // Default income categories
            ['name' => 'Salary', 'type' => 'income', 'color' => '#a3e635'],         // lime-400
            ['name' => 'Gift', 'type' => 'income', 'color' => '#fcd34d'],           // amber-300
            ['name' => 'Investment', 'type' => 'income', 'color' => '#60a5fa'],     // blue-400
            ['name' => 'Other', 'type' => 'income', 'color' => '#6b7280'],          // gray-500
        ];

        foreach ($categories as $category) {
            Category::firstOrCreate(
                [
                    'user_id' => null,
                    'name' => $category['name'],
                    'type' => $category['type'],
                ],
                ['color' => $category['color']]
            );
        }
    }
}
