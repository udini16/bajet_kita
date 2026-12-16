<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CategoryTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_sees_default_and_own_categories_only(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();

        $defaultCat = Category::create([
            'user_id' => null,
            'name' => 'Food',
            'type' => 'expense',
            'color' => '#10b981',
        ]);

        $ownExpense = $user->categories()->create([
            'name' => 'Pets',
            'type' => 'expense',
            'color' => '#ff6b6b',
        ]);

        $ownIncome = $user->categories()->create([
            'name' => 'Freelance',
            'type' => 'income',
            'color' => '#4ade80',
        ]);

        $otherCat = $otherUser->categories()->create([
            'name' => 'Private',
            'type' => 'expense',
            'color' => '#123456',
        ]);

        Sanctum::actingAs($user);

        $response = $this->getJson('/api/categories?type=expense');

        $response->assertOk()
            ->assertJsonFragment(['id' => $defaultCat->id, 'name' => 'Food'])
            ->assertJsonFragment(['id' => $ownExpense->id, 'name' => 'Pets'])
            ->assertJsonMissing(['id' => $ownIncome->id, 'name' => 'Freelance'])
            ->assertJsonMissing(['id' => $otherCat->id, 'name' => 'Private']);
    }

    public function test_user_can_create_custom_category(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/categories', [
            'name' => 'Subscriptions',
            'type' => 'expense',
            'color' => '#5a5ca8',
        ]);

        $response->assertCreated()
            ->assertJsonFragment([
                'user_id' => $user->id,
                'name' => 'Subscriptions',
                'type' => 'expense',
                'color' => '#5a5ca8',
            ]);

        $this->assertDatabaseHas('categories', [
            'user_id' => $user->id,
            'name' => 'Subscriptions',
            'type' => 'expense',
            'color' => '#5a5ca8',
        ]);
    }

    public function test_create_category_rejects_duplicate_name_and_invalid_color(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        Category::create([
            'user_id' => null,
            'name' => 'Food',
            'type' => 'expense',
            'color' => '#10b981',
        ]);

        // Case-insensitive duplicate against default category
        $this->postJson('/api/categories', [
            'name' => 'food',
            'type' => 'expense',
            'color' => '#112233',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['name']);

        // Invalid hex color
        $this->postJson('/api/categories', [
            'name' => 'Gaming',
            'type' => 'expense',
            'color' => 'red',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['color']);
    }

    public function test_user_can_update_own_custom_category(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $category = $user->categories()->create([
            'name' => 'Pets',
            'type' => 'expense',
            'color' => '#ff0000',
        ]);

        $response = $this->putJson("/api/categories/{$category->id}", [
            'name' => 'Pet Care',
            'color' => '#00ff00',
        ]);

        $response->assertOk()
            ->assertJsonFragment([
                'id' => $category->id,
                'name' => 'Pet Care',
                'color' => '#00ff00',
            ]);

        $this->assertDatabaseHas('categories', [
            'id' => $category->id,
            'name' => 'Pet Care',
            'color' => '#00ff00',
        ]);
    }

    public function test_user_cannot_update_default_or_another_users_category(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();

        $defaultCat = Category::create([
            'user_id' => null,
            'name' => 'Food',
            'type' => 'expense',
            'color' => '#10b981',
        ]);

        $otherCat = $otherUser->categories()->create([
            'name' => 'Other Secret',
            'type' => 'expense',
            'color' => '#abcdef',
        ]);

        Sanctum::actingAs($user);

        $this->putJson("/api/categories/{$defaultCat->id}", [
            'name' => 'Changed Default',
        ])->assertForbidden();

        $this->putJson("/api/categories/{$otherCat->id}", [
            'name' => 'Hacked Category',
        ])->assertForbidden();
    }

    public function test_cannot_change_category_type_when_transactions_exist(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $category = $user->categories()->create([
            'name' => 'Coffee',
            'type' => 'expense',
            'color' => '#a16207',
        ]);

        $user->expenses()->create([
            'category_id' => $category->id,
            'amount' => 12.50,
            'description' => 'Latte',
            'date' => '2026-12-17',
        ]);

        $this->putJson("/api/categories/{$category->id}", [
            'type' => 'income',
        ])->assertUnprocessable();

        $this->assertDatabaseHas('categories', [
            'id' => $category->id,
            'type' => 'expense',
        ]);
    }

    public function test_user_can_delete_unused_custom_category(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $category = $user->categories()->create([
            'name' => 'Temp',
            'type' => 'expense',
            'color' => '#999999',
        ]);

        $this->deleteJson("/api/categories/{$category->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('categories', ['id' => $category->id]);
    }

    public function test_user_cannot_delete_default_or_another_users_category(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();

        $defaultCat = Category::create([
            'user_id' => null,
            'name' => 'Food',
            'type' => 'expense',
            'color' => '#10b981',
        ]);

        $otherCat = $otherUser->categories()->create([
            'name' => 'Other Plan',
            'type' => 'expense',
            'color' => '#111111',
        ]);

        Sanctum::actingAs($user);

        $this->deleteJson("/api/categories/{$defaultCat->id}")->assertForbidden();
        $this->deleteJson("/api/categories/{$otherCat->id}")->assertForbidden();

        $this->assertDatabaseHas('categories', ['id' => $defaultCat->id]);
        $this->assertDatabaseHas('categories', ['id' => $otherCat->id]);
    }

    public function test_cannot_delete_category_with_existing_transactions(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $expenseCat = $user->categories()->create([
            'name' => 'Coffee',
            'type' => 'expense',
            'color' => '#a16207',
        ]);

        $expense = $user->expenses()->create([
            'category_id' => $expenseCat->id,
            'amount' => 15.00,
            'description' => 'Espresso',
            'date' => '2026-12-17',
        ]);

        $incomeCat = $user->categories()->create([
            'name' => 'Bonus',
            'type' => 'income',
            'color' => '#22c55e',
        ]);

        $income = $user->incomes()->create([
            'category_id' => $incomeCat->id,
            'amount' => 500.00,
            'description' => 'Year-end bonus',
            'date' => '2026-12-17',
        ]);

        $this->deleteJson("/api/categories/{$expenseCat->id}")->assertUnprocessable();
        $this->deleteJson("/api/categories/{$incomeCat->id}")->assertUnprocessable();

        $this->assertDatabaseHas('categories', ['id' => $expenseCat->id]);
        $this->assertDatabaseHas('expenses', ['id' => $expense->id]);
        $this->assertDatabaseHas('categories', ['id' => $incomeCat->id]);
        $this->assertDatabaseHas('incomes', ['id' => $income->id]);
    }
}
